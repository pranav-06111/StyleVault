import { getPool, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { revokeOtherUserSessions } from '../repositories/session.repo.js';
import { findUserAuthById, updateUserProfile } from '../repositories/user.repo.js';
import { AppError } from '../utils/AppError.js';
import { verifyPassword } from '../utils/password.js';
import { signAccessToken } from '../utils/tokens.js';

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}

/**
 * Updates the authenticated user's profile (name and/or email).
 * Changing email requires currentPassword verification and revokes other active sessions.
 */
export async function updateProfile(
  { userId, currentSessionId, name, email, currentPassword },
  { pool = getPool(), config = env } = {}
) {
  try {
    return await withTransaction(async (client) => {
      const existing = await findUserAuthById(userId, client);
      if (!existing) {
        throw new AppError(401, 'UNAUTHORIZED', 'User account not found.');
      }

      const isEmailChanging = email !== undefined && email !== existing.email;

      if (isEmailChanging) {
        if (!currentPassword) {
          throw new AppError(
            401,
            'INVALID_CREDENTIALS',
            'Current password is required to change your email address.'
          );
        }
        const valid = await verifyPassword(currentPassword, existing.password_hash);
        if (!valid) {
          throw new AppError(401, 'INVALID_CREDENTIALS', 'Current password is incorrect.');
        }
      }

      const updated = await updateUserProfile(
        userId,
        {
          name: name !== undefined ? name : undefined,
          email: isEmailChanging ? email : undefined,
        },
        client
      );

      if (!updated) {
        throw new AppError(404, 'NOT_FOUND', 'User not found.');
      }

      let accessToken = null;
      if (isEmailChanging && currentSessionId) {
        await revokeOtherUserSessions(userId, currentSessionId, client);
        accessToken = signAccessToken(
          { userId: updated.id, sessionId: currentSessionId, email: updated.email },
          config
        );
      }

      return { user: toPublicUser(updated), accessToken };
    }, pool);
  } catch (err) {
    if (err instanceof AppError && err.code === 'CONFLICT') {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    }
    throw err;
  }
}
