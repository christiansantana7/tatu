const DEFAULT_TIMEOUT_MS = 5000;

const failures = new Map();
// Why a source last failed (an HTTP status or an error name), told only once.
export function takeFailure(hostname) {
  const why = failures.get(hostname) || '';
  failures.delete(hostname);
  return why;
}

// Returns parsed JSON, or null on any network/HTTP/parse failure. Sources are best-effort.
export async function fetchJson(url, { timeoutMs = DEFAULT_TIMEOUT_MS, headers = {} } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      headers: { accept: 'application/json', ...headers },
      signal: controller.signal,
      credentials: 'omit',
    });
    if (!response.ok) {
      failures.set(new URL(url).hostname, String(response.status));
      return null;
    }
    return await response.json();
  } catch (error) {
    failures.set(new URL(url).hostname, error.name);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function truncate(text, max = 1200) {
  if (typeof text !== 'string') return '';
  const clean = text.trim();
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}
