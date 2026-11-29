/**
 * A `fetch` that runs over the sealed relay instead of the network.
 *
 * The app keeps its entire REST client unchanged: this shim parses the same
 * URL, sends `{method, path, body}` through the relay, and rebuilds a
 * `Response`. Nothing endpoint-specific lives here.
 */

import type { RelayClient } from './relay';

export function createRelayFetch(relay: RelayClient): typeof fetch {
  const impl = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const parsed = new URL(url);
    const method = (init?.method ?? 'GET').toUpperCase();
    const body = typeof init?.body === 'string' ? init.body : undefined;

    const headers: Record<string, string> = {};
    const raw = init?.headers;
    if (raw !== undefined && raw !== null) {
      if (typeof (raw as Headers).forEach === 'function') {
        (raw as Headers).forEach((value, key) => {
          headers[key] = value;
        });
      } else if (Array.isArray(raw)) {
        for (const [key, value] of raw) headers[key] = value;
      } else {
        Object.assign(headers, raw as Record<string, string>);
      }
    }

    const result = await relay.http(method, `${parsed.pathname}${parsed.search}`, body, headers);
    return new Response(result.text, { status: result.status, headers: result.headers });
  };
  return impl as typeof fetch;
}
