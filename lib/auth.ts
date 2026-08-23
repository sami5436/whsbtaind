import { cookies } from "next/headers";
import { timingSafeEqual } from "node:crypto";

export const AUTH_COOKIE = "whsbtaind_key";

/** Constant-time compare against APP_PASSPHRASE. Fails closed when unset. */
export function matches(candidate: string | undefined | null): boolean {
  const secret = process.env.APP_PASSPHRASE;
  if (!secret || !candidate) return false;

  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(secret, "utf8");
  // timingSafeEqual throws on a length mismatch, so that has to be checked first
  if (a.length !== b.length) return false;

  return timingSafeEqual(a, b);
}

/** Reads the write-access cookie. Reads are public; only writes call this. */
export async function isUnlocked(): Promise<boolean> {
  const jar = await cookies();
  return matches(jar.get(AUTH_COOKIE)?.value);
}

export const LOCKED = { error: "locked — run /login <passphrase>" };
