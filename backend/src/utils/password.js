import bcrypt from 'bcrypt';
import { env } from '../config/env.js';

// Precomputed valid bcrypt hash used to equalize timing when an email does not exist.
const DUMMY_BCRYPT_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

/**
 * Hashes a plaintext password using bcrypt with the configured cost factor.
 */
export async function hashPassword(plainPassword, cost = env.bcryptCost) {
  return bcrypt.hash(plainPassword, cost);
}

/**
 * Compares a plaintext password against a stored bcrypt hash.
 * Runs a dummy comparison if no hash is provided to mitigate timing enumeration.
 */
export async function verifyPassword(plainPassword, passwordHash) {
  if (!passwordHash) {
    await bcrypt.compare(plainPassword, DUMMY_BCRYPT_HASH);
    return false;
  }
  return bcrypt.compare(plainPassword, passwordHash);
}
