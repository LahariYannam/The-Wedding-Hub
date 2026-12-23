import "server-only";

import { argon2id, hash, verify } from "argon2";

export function hashPassword(password: string) {
  return hash(password, { type: argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
}

export async function passwordMatches(password: string, passwordHash?: string) {
  if (passwordHash) return verify(passwordHash, password);
  // Do comparable work for an unknown email instead of returning early.
  await hashPassword(password);
  return false;
}
