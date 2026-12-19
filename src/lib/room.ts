import { connect as mqttConnect, type MqttClient } from 'mqtt';

export interface RoomInfo {
  code: string;
  token: string;
}

export type ConnectionStatus = 'connecting' | 'online' | 'offline';

export interface JoinRequest {
  type: 'join';
  clientId: string;
  code?: string;
  name: string;
  dept?: string;
  ts: number;
}

export interface JoinAck {
  type: 'ack';
  clientId: string;
  status: 'added' | 'dup';
  assignedCode: string;
  name: string;
  dept?: string;
  total: number;
}

export interface WinnerSummary {
  code: string;
  name?: string;
  dept?: string;
  prizeName: string;
  gift: string;
  icon: string;
  overall: number;
}

export interface RoomStateMsg {
  type: 'state';
  phase: 'lobby' | 'countdown' | 'racing' | 'finished';
  total: number;
  winners?: WinnerSummary[];
}

export type RoomMessage = JoinRequest | JoinAck | RoomStateMsg;

const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];

const TOPIC_PREFIX = 'fepv-haidang/v1';

const randChars = (len: number, alphabet: string) => {
  let out = '';
  const arr = new Uint8Array(len);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  for (let i = 0; i < len; i++) out += alphabet[arr[i] % alphabet.length];
  return out;
};

export function createRoom(): RoomInfo {
  return {
    code: 'HD-' + randChars(4, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'),
    token: randChars(10, 'abcdefghjkmnpqrstuvwxyz23456789'),
  };
}

export function createClientId(): string {
  return 'g_' + randChars(10, 'abcdefghijklmnopqrstuvwxyz0123456789');
}

export function sanitizeField(raw: string, maxLen = 40): string {
  return raw
    .replace(/[\r\n\t,;]+/g, ' ')
    .replace(/\s[-–—|]\s/g, ' ')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function buildJoinUrl(baseUrl: string, room: RoomInfo): string {
  const clean = baseUrl.trim().replace(/\/+$/, '');
  return `${clean}/?join=${encodeURIComponent(room.code)}&k=${encodeURIComponent(room.token)}`;
}

export function parseJoinParams(): RoomInfo | null {
  try {
    const sp = new URLSearchParams(window.location.search);
    const code = sp.get('join')?.trim();
    const token = sp.get('k')?.trim();
    if (!code || !token) return null;
    if (!/^[A-Za-z0-9_-]{3,20}$/.test(code) || !/^[A-Za-z0-9_-]{4,32}$/.test(token)) return null;
    return { code, token };
  } catch {
    return null;
  }
}

export function isLocalhostUrl(url: string): boolean {
  try {
    const h = new URL(url).hostname;
    return h === 'localhost' || h === '127.0.0.1' || h === '::1';
  } catch {
    return false;
  }
}

export interface RoomChannel {
  sendJoin: (msg: JoinRequest) => void;
  sendAck: (msg: JoinAck) => void;
  sendState: (msg: RoomStateMsg) => void;
  close: () => void;
}

/**
 * Kênh giao tiếp realtime 100% phía client (không cần backend):
 * - Dùng MQTT qua WSS (chạy xuyên mạng công ty / 4G / Vercel HTTPS)
 * - Kết hợp BroadcastChannel để test 2 tab ngay trên cùng 1 trình duyệt kể cả khi offline.
 */
export function openRoomChannel(
  room: RoomInfo,
  role: 'host' | 'guest',
  handlers: {
    onMessage: (msg: RoomMessage) => void;
    onStatus: (status: ConnectionStatus) => void;
  },
): RoomChannel {
  const roomKey = `${room.code}-${room.token}`;
  const joinTopic = `${TOPIC_PREFIX}/${roomKey}/join`;
  const eventTopic = `${TOPIC_PREFIX}/${roomKey}/event`;
  const subscribeTopic = role === 'host' ? joinTopic : eventTopic;

  let closed = false;
  let brokerIdx = 0;
  let failCount = 0;
  let client: MqttClient | null = null;
  let bc: BroadcastChannel | null = null;

  const deliver = (raw: unknown) => {
    if (!raw || typeof raw !== 'object') return;
    const m = raw as Record<string, unknown>;
    if (m.type === 'join' && role === 'host' && typeof m.clientId === 'string' && typeof m.name === 'string') {
      const name = sanitizeField(m.name, 40);
      if (!name) return;
      handlers.onMessage({
        type: 'join',
        clientId: sanitizeField(m.clientId, 32),
        code: typeof m.code === 'string' ? sanitizeField(m.code, 24) || undefined : undefined,
        name,
        dept: typeof m.dept === 'string' ? sanitizeField(m.dept, 32) || undefined : undefined,
        ts: typeof m.ts === 'number' ? m.ts : Date.now(),
      });
    } else if (m.type === 'ack' && role === 'guest' && typeof m.clientId === 'string' && typeof m.assignedCode === 'string') {
      handlers.onMessage({
        type: 'ack',
        clientId: m.clientId,
        status: m.status === 'dup' ? 'dup' : 'added',
        assignedCode: m.assignedCode,
        name: typeof m.name === 'string' ? m.name : '',
        dept: typeof m.dept === 'string' ? m.dept : undefined,
        total: typeof m.total === 'number' ? m.total : 0,
      });
    } else if (m.type === 'state' && role === 'guest' && typeof m.phase === 'string') {
      handlers.onMessage(m as unknown as RoomStateMsg);
    }
  };

  // Same-browser instant sync
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(`fepv-haidang:${roomKey}`);
      bc.onmessage = (ev) => deliver(ev.data);
    }
  } catch {
    /* ignore */
  }

  const connect = () => {
    if (closed) return;
    handlers.onStatus('connecting');
    const url = BROKERS[brokerIdx % BROKERS.length];
    let c: MqttClient;
    try {
      c = mqttConnect(url, {
        clientId: `${role}_${randChars(8, 'abcdefghijklmnopqrstuvwxyz0123456789')}`,
        clean: true,
        connectTimeout: 7000,
        reconnectPeriod: 3500,
        keepalive: 30,
      });
    } catch {
      handlers.onStatus('offline');
      return;
    }
    client = c;

    c.on('connect', () => {
      if (closed) return;
      failCount = 0;
      c.subscribe(subscribeTopic, { qos: 0 }, (err) => {
        if (!closed) handlers.onStatus(err ? 'offline' : 'online');
      });
    });

    c.on('message', (_topic, payload) => {
      if (closed) return;
      try {
        deliver(JSON.parse(payload.toString()));
      } catch {
        /* ignore bad json */
      }
    });

    c.on('offline', () => {
      if (!closed) handlers.onStatus('offline');
    });

    c.on('error', () => {
      failCount++;
      if (!closed) handlers.onStatus('offline');
      if (failCount >= 2 && !closed) {
        failCount = 0;
        brokerIdx++;
        c.end(true);
        connect();
      }
    });
  };

  connect();

  const publish = (topic: string, msg: RoomMessage, retain = false) => {
    try {
      bc?.postMessage(msg);
    } catch {
      /* ignore */
    }
    try {
      if (client && client.connected) {
        client.publish(topic, JSON.stringify(msg), { qos: 0, retain });
      }
    } catch {
      /* ignore */
    }
  };

  return {
    sendJoin: (msg) => publish(joinTopic, msg),
    sendAck: (msg) => publish(eventTopic, msg),
    sendState: (msg) => publish(eventTopic, msg, true),
    close: () => {
      closed = true;
      try {
        bc?.close();
      } catch {
        /* ignore */
      }
      try {
        client?.end(true);
      } catch {
        /* ignore */
      }
    },
  };
}
