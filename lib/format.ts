/** Accepts "today", "yesterday", "2026-08-23", "8/23", "8-23". Returns YYYY-MM-DD. */
export function parseDate(input: string): string | null {
  const raw = input.trim().toLowerCase();
  const now = new Date();

  if (!raw || raw === "today") return iso(now);
  if (raw === "yesterday") {
    now.setDate(now.getDate() - 1);
    return iso(now);
  }

  const full = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (full) {
    return check(Number(full[1]), Number(full[2]), Number(full[3]));
  }

  // bare month/day means this year
  const short = raw.match(/^(\d{1,2})[-/](\d{1,2})$/);
  if (short) {
    return check(now.getFullYear(), Number(short[1]), Number(short[2]));
  }

  return null;
}

function check(y: number, m: number, d: number): string | null {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;

  // rejects things like feb 31, which Date would otherwise roll forward
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (
    probe.getUTCFullYear() !== y ||
    probe.getUTCMonth() !== m - 1 ||
    probe.getUTCDate() !== d
  ) {
    return null;
  }

  // formatted from the numbers we were given, never from the Date, so a
  // timezone behind UTC cannot shift the day backwards
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** Only for today/yesterday, which are local-clock ideas. */
function iso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** "2026-08-23" -> "aug 23" (or "aug 23 '25" when it is not this year) */
export function shortDate(value: string): string {
  const [y, m, d] = value.split("-").map(Number);
  const months = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
  const label = `${months[m - 1]} ${d}`;
  const thisYear = new Date().getFullYear();
  return y === thisYear ? label : `${label} '${String(y).slice(2)}`;
}

/** ratings print as 8 or 8.5, never 8.0 */
export function fmtRating(rating: number): string {
  return Number.isInteger(rating) ? String(rating) : rating.toFixed(1);
}
