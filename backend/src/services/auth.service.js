import { getPool, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import {
  createSession,
  findSessionByRefreshHashForUpdate,
  revokeAllUserSessions,
  revokeOtherUserSessions,
  revokeSessionById,
  revokeSessionByRefreshHash,
} from '../repositories/session.repo.js';
import {
  createUser,
  findPublicUserById,
  findUserAuthById,
  findUserByEmail,
  updatePasswordHash,
} from '../repositories/user.repo.js';
import { AppError } from '../utils/AppError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import {
  generateCsrfToken,
  generateRefreshToken,
  hashRefreshToken,
  signAccessToken,
  verifyAccessToken,
} from '../utils/tokens.js';

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}

function getRefreshExpiryDate(config) {
  return new Date(Date.now() + config.jwtRefreshExpiresDays * 24 * 60 * 60 * 1000);
}

async function issueSessionTokens({ user, userAgent, ipAddress, client, config }) {
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashRefreshToken(refreshToken);
  const expiresAt = getRefreshExpiryDate(config);

  const session = await createSession(
    {
      userId: user.id,
      refreshTokenHash,
      expiresAt,
      userAgent,
      ipAddress,
    },
    client
  );

  const accessToken = signAccessToken(
    {
      userId: user.id,
      sessionId: session.id,
      email: user.email,
    },
    config
  );

  const csrfToken = generateCsrfToken();

  return {
    session,
    tokens: { accessToken, refreshToken, csrfToken },
  };
}

export async function registerUser(
  { name, email, password, userAgent = null, ipAddress = null },
  { pool = getPool(), config = env } = {}
) {
  const passwordHash = await hashPassword(password, config.bcryptCost);

  try {
    return await withTransaction(async (client) => {
      const user = await createUser({ name, email, passwordHash }, client);
      const { tokens } = await issueSessionTokens({
        user,
        userAgent,
        ipAddress,
        client,
        config,
      });

      return {
        user: toPublicUser(user),
        tokens,
      };
    }, pool);
  } catch (err) {
    if (err instanceof AppError && err.code === 'CONFLICT') {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    }
    throw err;
  }
}

export async function loginUser(
  { email, password, userAgent = null, ipAddress = null },
  { pool = getPool(), config = env } = {}
) {
  const user = await findUserByEmail(email, pool);
  const passwordValid = await verifyPassword(password, user?.password_hash ?? null);

  if (!user || !passwordValid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  return withTransaction(async (client) => {
    const { tokens } = await issueSessionTokens({
      user,
      userAgent,
      ipAddress,
      client,
      config,
    });

    return {
      user: toPublicUser(user),
      tokens,
    };
  }, pool);
}

export async function refreshSession(
  { refreshToken, userAgent = null, ipAddress = null },
  { pool = getPool(), config = env } = {}
) {
  if (!refreshToken) {
    throw new AppError(401, 'UNAUTHORIZED', 'Refresh token is required.');
  }

  const tokenHash = hashRefreshToken(refreshToken);

  const outcome = await withTransaction(async (client) => {
    const existing = await findSessionByRefreshHashForUpdate(tokenHash, client);

    if (!existing) {
      return { status: 'not_found' };
    }

    if (existing.revoked_at !== null) {
      await revokeAllUserSessions(existing.user_id, client);
      return { status: 'reused' };
    }

    if (new Date(existing.expires_at) <= new Date()) {
      await revokeSessionById(existing.id, client);
      return { status: 'expired' };
    }

    await revokeSessionById(existing.id, client);

    const user = await findPublicUserById(existing.user_id, client);
    if (!user) {
      return { status: 'not_found' };
    }

    const { tokens } = await issueSessionTokens({
      user,
      userAgent,
      ipAddress,
      client,
      config,
    });

    return { status: 'rotated', tokens };
  }, pool);

  if (outcome.status === 'reused') {
    throw new AppError(401, 'UNAUTHORIZED', 'Refresh token reuse detected. Sessions revoked.');
  }
  if (outcome.status === 'expired') {
    throw new AppError(401, 'UNAUTHORIZED', 'Refresh token has expired.');
  }
  if (outcome.status !== 'rotated') {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid refresh token.');
  }

  return { tokens: outcome.tokens };
}

export async function getCurrentUser(userId, { pool = getPool() } = {}) {
  const user = await findPublicUserById(userId, pool);
  if (!user) {
    throw new AppError(401, 'UNAUTHORIZED', 'User account not found.');
  }
  return toPublicUser(user);
}

export async function logoutSession(
  { accessToken, refreshToken },
  { pool = getPool(), config = env } = {}
) {
  if (accessToken) {
    try {
      const payload = verifyAccessToken(accessToken, config);
      await revokeSessionById(payload.sessionId, pool);
    } catch {
      // Ignore invalid/expired access token during logout; fall back to refresh token
    }
  }

  if (refreshToken) {
    await revokeSessionByRefreshHash(hashRefreshToken(refreshToken), pool);
  }
}

export async function changePassword(
  { userId, currentSessionId, currentPassword, newPassword },
  { pool = getPool(), config = env } = {}
) {
  const user = await findUserAuthById(userId, pool);
  if (!user) {
    throw new AppError(401, 'UNAUTHORIZED', 'User account not found.');
  }

  const isMatch = await verifyPassword(currentPassword, user.password_hash);
  if (!isMatch) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Current password is incorrect.');
  }

  const newPasswordHash = await hashPassword(newPassword, config.bcryptCost);

  await withTransaction(async (client) => {
    await updatePasswordHash(userId, newPasswordHash, client);
    await revokeOtherUserSessions(userId, currentSessionId, client);
  }, pool);
}
