import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createPool, withTransaction } from '../config/db.js';
import { parseEnv } from '../config/env.js';
import { createUser } from '../repositories/user.repo.js';
import { AppError } from '../utils/AppError.js';
import { hashPassword } from '../utils/password.js';
import { registerSchema } from '../validators/auth.validator.js';

/**
 * Provisions the single private owner account inside a transaction.
 * Refuses to proceed if any user already exists in the target database.
 */
export async function provisionOwnerAccount(
  { name, email, password },
  { pool, config }
) {
  const parsed = registerSchema.body.safeParse({ name, email, password });
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message,
    }));
    throw new AppError(400, 'VALIDATION_ERROR', details[0]?.message || 'Invalid owner credentials.', details);
  }

  const passwordHash = await hashPassword(parsed.data.password, config.bcryptCost);

  try {
    return await withTransaction(async (client) => {
      const { rows } = await client.query('SELECT COUNT(*)::int AS count FROM users');
      if (rows[0].count > 0) {
        throw new AppError(
          409,
          'OWNER_ALREADY_EXISTS',
          'At least one user already exists in this database. Aborting owner provisioning.'
        );
      }

      const user = await createUser(
        {
          name: parsed.data.name,
          email: parsed.data.email,
          passwordHash,
        },
        client
      );

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.created_at,
      };
    }, pool);
  } catch (err) {
    if (err instanceof AppError && err.code === 'CONFLICT') {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    }
    throw err;
  }
}

function askQuestion(rl, prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => resolve(answer));
  });
}

function askHiddenPassword(prompt) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error('Interactive TTY is required for hidden password entry.'));
      return;
    }

    process.stdout.write(prompt);
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    let value = '';
    function onData(char) {
      if (char === '\r' || char === '\n' || char === '\u0004') {
        stdin.setRawMode(wasRaw);
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        resolve(value);
      } else if (char === '\u0003') {
        stdin.setRawMode(wasRaw);
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        reject(new Error('Cancelled by user.'));
      } else if (char === '\u007f' || char === '\b') {
        if (value.length > 0) value = value.slice(0, -1);
      } else {
        value += char;
      }
    }

    stdin.on('data', onData);
  });
}

async function main() {
  const envArgIdx = process.argv.indexOf('--env-file');
  const envFilePath =
    envArgIdx !== -1 && process.argv[envArgIdx + 1]
      ? process.argv[envArgIdx + 1]
      : '.env.production.local';

  const rawText = await fs.readFile(envFilePath, 'utf8');
  const rawEnv = dotenv.parse(rawText);
  const config = parseEnv(rawEnv);

  if (!config.isProduction) {
    throw new Error('Owner provisioning CLI requires NODE_ENV=production in the target env file.');
  }

  const targetUrl = rawEnv.DIRECT_DATABASE_URL || config.databaseUrl;
  const parsedUrl = new URL(targetUrl);
  const hostPrefix = parsedUrl.hostname.split('.')[0].slice(0, 8) + '...';
  const region = parsedUrl.hostname.split('.').slice(1).join('.');

  console.log('Target Production Database:', {
    hostPrefix,
    region,
    database: parsedUrl.pathname.replace(/^\//, ''),
  });

  const pool = createPool(targetUrl, { max: 1, connectionTimeoutMillis: 15000 });
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  try {
    const confirm = (await askQuestion(rl, 'Confirm provisioning single owner account here (yes/no): ')).trim().toLowerCase();
    if (confirm !== 'yes') {
      console.log('Aborted.');
      return;
    }

    const name = await askQuestion(rl, 'Owner full name: ');
    const email = await askQuestion(rl, 'Owner email: ');
    rl.close();

    const password = await askHiddenPassword('Owner password (hidden): ');
    const confirmPassword = await askHiddenPassword('Confirm password (hidden): ');
    if (password !== confirmPassword) {
      throw new Error('Passwords do not match.');
    }

    const owner = await provisionOwnerAccount({ name, email, password }, { pool, config });
    console.log(`Owner account provisioned: id=${owner.id} email=${owner.email}`);
  } finally {
    rl.close();
    await pool.end();
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  main().catch((err) => {
    console.error('Owner provisioning failed:', err.message);
    process.exit(1);
  });
}
