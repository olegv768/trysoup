/**
 * A value from a fixed table by a key that comes from the data. Own keys only, so a status or
 * link kind such as "constructor" or "__proto__" never picks up Object.prototype members.
 */
export function lookup<T>(table: Record<string, T>, key: string): T | undefined {
  return Object.hasOwn(table, key) ? table[key] : undefined;
}
