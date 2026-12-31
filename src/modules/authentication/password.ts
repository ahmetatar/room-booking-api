import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

/** Node's default cost. It is stored with each hash, so that a later cost leaves old hashes readable. */
const COST = { N: 16384, r: 8, p: 1 };

const toStored = (salt: Buffer, key: Buffer) => ['scrypt', COST.N, COST.r, COST.p, salt.toString('base64'), key.toString('base64')].join('$');

/** Checked when an email has no account, so that the answer takes as long as for a wrong password. */
const NOBODY = toStored(Buffer.alloc(16), Buffer.alloc(64));

/**
 * scrypt keys an HMAC with its input, which pads it with zero bytes up to 64 and replaces a longer one by its SHA-256.
 * A password where that would matter goes in as its SHA-256 after the byte 0xFF, which no UTF-8 text has; others as they are.
 */
function scryptInput(password: string): Buffer {
  const bytes = Buffer.from(password);
  if (bytes.length <= 64 && !bytes.includes(0)) return bytes;
  return Buffer.concat([Buffer.from([0xff]), createHash('sha256').update(bytes).digest()]);
}

const derive = (password: string, salt: Buffer, options: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(scryptInput(password), salt, 64, options, (error, key) => (error ? reject(error) : resolve(key)));
  });

/** What is stored for a password: `scrypt$N$r$p$salt$key`, with a salt of its own. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, COST);
  return toStored(salt, key);
}

/** Whether this is the password of the stored hash; never without one. */
export async function isPassword(password: string, stored: string | undefined): Promise<boolean> {
  const [, N, r, p, salt, key] = (stored ?? NOBODY).split('$') as [string, string, string, string, string, string];
  const derived = await derive(password, Buffer.from(salt, 'base64'), { N: Number(N), r: Number(r), p: Number(p) });
  // scrypt reads half of a surrogate pair as U+FFFD, so such a text could pass for another password.
  return timingSafeEqual(derived, Buffer.from(key, 'base64')) && stored !== undefined && password.isWellFormed();
}
