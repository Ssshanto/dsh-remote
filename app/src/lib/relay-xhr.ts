/**
 * An XMLHttpRequest-shaped reader over the relay's `stream` RPC.
 *
 * `SseConnection` is built around XHR: it opens one, reads `responseText`
 * incrementally on progress, and reconnects on readyState 4. Instead of
 * rewriting it, this object behaves the same way and is fed by relay frames.
 * The SSE parser, backoff, and idle handling all stay byte-identical.
 */

import { Buffer } from 'buffer';

import type { RelayClient } from './relay';

type Handler = (() => void) | null;

export class RelayXhr {
  readyState = 0;
  status = 0;
  responseText = '';
  onreadystatechange: Handler = null;
  onprogress: Handler = null;
  onerror: Handler = null;
  onabort: Handler = null;
  ontimeout: Handler = null;

  private readonly id = `xhr-${Math.random().toString(36).slice(2)}`;
  private url = '';
  private off: (() => void) | null = null;
  private finished = false;

  constructor(private readonly relay: RelayClient) {}

  open(_method: string, url: string): void {
    this.url = url;
    this.readyState = 1;
  }

  // Headers are carried by the host's own request; nothing to forward.
  setRequestHeader(): void {}

  send(): void {
    this.off = this.relay.onStream((frame) => {
      if (frame.id !== this.id || this.finished) return;
      if (frame.t === 'stream-open') {
        this.status = Number(frame.status ?? 0);
        this.readyState = 3;
        this.onreadystatechange?.();
        this.onprogress?.();
        return;
      }
      if (frame.t === 'stream-chunk') {
        this.responseText += Buffer.from(String(frame.chunk ?? ''), 'base64').toString('utf8');
        this.readyState = 3;
        this.onreadystatechange?.();
        this.onprogress?.();
        return;
      }
      if (frame.t === 'stream-end') {
        this.finished = true;
        this.readyState = 4;
        this.onreadystatechange?.();
        return;
      }
      if (frame.t === 'stream-error') {
        this.finished = true;
        this.readyState = 4;
        this.status = 0;
        this.onreadystatechange?.();
        this.onerror?.();
      }
    });

    void this.relay
      .rpc('stream', { id: this.id, path: this.path() })
      .catch(() => {
        if (this.finished) return;
        this.finished = true;
        this.readyState = 4;
        this.status = 0;
        this.onreadystatechange?.();
        this.onerror?.();
      });
  }

  abort(): void {
    if (this.finished) return;
    this.finished = true;
    this.off?.();
    this.off = null;
    void this.relay.rpc('stream-close', { id: this.id }).catch(() => {});
    this.readyState = 0;
    this.onabort?.();
  }

  private path(): string {
    // The app builds absolute URLs; the host needs only the path and query.
    const query = this.url.indexOf('?');
    const withoutScheme = this.url.replace(/^[a-z]+:\/\/[^/]+/iu, '');
    return withoutScheme.length > 0 ? withoutScheme : query >= 0 ? this.url.slice(query) : '/';
  }
}
