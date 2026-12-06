/**
 * Normalize a user-entered backend base URL. Returns null when the value
 * cannot be used as an http(s) origin.
 *
 * The value is only ever stored locally; never log it.
 */
export function normalizeBaseUrl(input: string): string | null {
  const raw = input.trim().replace(/\/+$/, "");
  if (!raw) return null;

  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw);
  if (hasScheme && !/^https?:\/\//i.test(raw)) return null;

  const withScheme = hasScheme ? raw : `https://${raw}`;

  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname) return null;
    url.search = "";
    url.hash = "";
    return url.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}
