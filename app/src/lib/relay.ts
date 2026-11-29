/**
 * Relay transport, app side.
 *
 * One outbound WebSocket to the relay as `role=client`. The host's public key
 * arrives in the pairing payload, so the first frame is already sealed. Two
 * shapes ride the socket:
 *
 *   rpc   request/response, used to tunnel the app's existing REST calls
 *   event push, used for session events instead of SSE
 */

import { Buffer } from 'buffer';

import { deriveKey, fromB64, generateKeypair, open, seal, toB64 } from './crypto';

export type RelayPairing = {
  relayBase: string;
  room: string;
  secret: string;
  pub: string;
  /** The stock harness's six-digit pairing code, carried by the QR. */
  code?: string;
};

export type RelayStatus = 'idle' | 'connecting' | 'ready' | 'closed';

type Pending = {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

const RECONNECT_MS = [1000, 2000, 5000, 10000, 20000];

export class RelayClient {
  private socket: WebSocket | null = null;
  private key: Uint8Array | null = null;
  private keypair = generateKeypair();
  private pending = new Map<number, Pending>();
  private nextId = 1;
  private attempts = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private closed = false;
  private eventListeners = new Set<(sessionId: string, event: unknown) => void>();
  private streamListeners = new Set<(frame: Record<string, unknown>) => void>();

  pairing: RelayPairing | null = null;
  status: RelayStatus = 'idle';

  constructor(private readonly onStatus?: (status: RelayStatus) => void) {}

  /** Point at a host and start dialing. Safe to call again to re-pair. */
  connect(pairing: RelayPairing): void {
    this.pairing = pairing;
    this.closed = false;
    this.keypair = generateKeypair();
    this.key = deriveKey(this.keypair.secretKey, fromB64(pairing.pub));
    this.dial();
  }

  private setStatus(status: RelayStatus): void {
    this.status = status;
    this.onStatus?.(status);
  }

  private dial(): void {
    if (this.closed || this.pairing === null) return;
    const base = this.pairing.relayBase.replace(/^http/, 'ws');
    const url = `${base}/ws?room=${encodeURIComponent(this.pairing.room)}&secret=${encodeURIComponent(this.pairing.secret)}&role=client`;
    this.setStatus('connecting');

    const socket = new WebSocket(url);
    socket.binaryType = 'arraybuffer';
    this.socket = socket;

    socket.onopen = () => {
      this.attempts = 0;
      socket.send(JSON.stringify({ t: 'hello', pub: toB64(this.keypair.publicKey), v: 1 }));
    };

    socket.onmessage = (event) => {
      if (typeof event.data === 'string') {
        let message: { t?: string; type?: string } | null = null;
        try {
          message = JSON.parse(event.data);
        } catch {
          return;
        }
        // The relay re-announces presence; nothing to do here.
        if (message?.type === 'presence') return;
        return;
      }
      if (this.key === null) return;
      let message: Record<string, unknown>;
      try {
        message = open(this.key, new Uint8Array(event.data as ArrayBuffer)) as Record<string, unknown>;
      } catch {
        return;
      }
      if (message.t === 'ready') {
        this.setStatus('ready');
        return;
      }
      if (message.t === 'res') {
        const pending = this.pending.get(Number(message.id));
        if (pending === undefined) return;
        this.pending.delete(Number(message.id));
        clearTimeout(pending.timer);
        if (message.ok === true) pending.resolve(message.data);
        else pending.reject(new Error(String(message.error ?? 'relay error')));
        return;
      }
      if (typeof message.t === 'string' && message.t.startsWith('stream')) {
        for (const listener of this.streamListeners) listener(message);
        return;
      }
      if (message.t === 'event') {
        const sessionId = String(message.sessionId ?? '');
        for (const listener of this.eventListeners) listener(sessionId, message.event);
      }
    };

    socket.onclose = () => {
      this.setStatus('closed');
      if (this.closed) return;
      const delay = RECONNECT_MS[Math.min(this.attempts, RECONNECT_MS.length - 1)];
      this.attempts += 1;
      this.timer = setTimeout(() => this.dial(), delay);
    };

    socket.onerror = () => {
      // onclose drives the retry.
    };
  }

  private send(message: Record<string, unknown>): void {
    if (this.socket === null || this.socket.readyState !== 1 || this.key === null) {
      throw new Error('relay not connected');
    }
    this.socket.send(seal(this.key, message));
  }

  rpc<T = unknown>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const id = this.nextId++;
      const timer = setTimeout(() => {
        if (this.pending.delete(id)) reject(new Error('relay timeout'));
      }, 20000);
      this.pending.set(id, { resolve: resolve as (value: unknown) => void, reject, timer });
      try {
        this.send({ t: 'rpc', id, method, params });
      } catch (error) {
        this.pending.delete(id);
        clearTimeout(timer);
        reject(error as Error);
      }
    });
  }

  /** Tunnel one HTTP call through the sealed channel. */
  async http(method: string, path: string, body?: string, headers?: Record<string, string>): Promise<{ status: number; headers: Record<string, string>; text: string }> {
    const result = await this.rpc<{ status: number; headers: Record<string, string>; body: string }>('http', {
      method,
      path,
      headers: headers ?? {},
      body: body === undefined ? null : toB64(new TextEncoder().encode(body)),
    });
    return {
      status: result.status,
      headers: result.headers,
      text: Buffer.from(result.body, 'base64').toString('utf8'),
    };
  }

  /** Frames of a streaming RPC: stream-open / stream-chunk / stream-end / stream-error. */
  onStream(listener: (frame: Record<string, unknown>) => void): () => void {
    this.streamListeners.add(listener);
    return () => this.streamListeners.delete(listener);
  }

  onEvent(listener: (sessionId: string, event: unknown) => void): () => void {
    this.eventListeners.add(listener);
    return () => this.eventListeners.delete(listener);
  }

  disconnect(): void {
    this.closed = true;
    if (this.timer !== null) clearTimeout(this.timer);
    this.socket?.close();
    this.socket = null;
    this.setStatus('idle');
  }
}
