import { Server as HttpServer, IncomingMessage } from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import { AUTH_COOKIE_NAME, verifyAccessToken } from '../../config/jwt';

export type AuthRealtimeEventType = 'AUTH_LOGOUT' | 'AUTH_UPDATED';

export interface AuthRealtimeEvent {
  type: AuthRealtimeEventType;
  userId: string;
}

const userSockets = new Map<string, Set<WebSocket>>();

function extractCookieValue(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    if (key === name) {
      return decodeURIComponent(trimmed.slice(eqIdx + 1));
    }
  }
  return null;
}

function registerSocket(userId: string, ws: WebSocket): void {
  let set = userSockets.get(userId);
  if (!set) {
    set = new Set<WebSocket>();
    userSockets.set(userId, set);
  }
  set.add(ws);

  ws.on('close', () => {
    const current = userSockets.get(userId);
    if (!current) return;
    current.delete(ws);
    if (current.size === 0) {
      userSockets.delete(userId);
    }
  });
}

export function attachAuthWebSocketServer(httpServer: HttpServer): WebSocketServer {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const token = extractCookieValue(req.headers.cookie, AUTH_COOKIE_NAME);
    if (!token) {
      ws.close(4001, 'Unauthorized');
      return;
    }

    try {
      const payload = verifyAccessToken(token);
      registerSocket(payload.sub, ws);
    } catch {
      ws.close(4001, 'Unauthorized');
    }
  });

  return wss;
}

export function broadcastAuthEvent(userId: string, type: AuthRealtimeEventType): void {
  const sockets = userSockets.get(userId);
  if (!sockets || sockets.size === 0) return;

  const message = JSON.stringify({ type, userId } satisfies AuthRealtimeEvent);
  for (const ws of sockets) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
    }
  }
}

