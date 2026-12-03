// Limits failed logins per address and username. Kept in memory, which is enough
// for a single server process; move it to the database if there are ever more.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const failures = new Map();

export const loginKey = (req, username) => `${req.ip}|${username.toLowerCase()}`;

export function isBlocked(key) {
  const entry = failures.get(key);
  if (entry && entry.resetAt <= Date.now()) failures.delete(key);
  return (failures.get(key)?.count ?? 0) >= MAX_FAILURES;
}

export function recordFailure(key) {
  if (failures.size > 10000) {
    for (const [k, v] of failures) if (v.resetAt <= Date.now()) failures.delete(k);
  }
  const entry = failures.get(key) ?? { count: 0, resetAt: Date.now() + WINDOW_MS };
  entry.count += 1;
  failures.set(key, entry);
}

export const clearFailures = (key) => failures.delete(key);
