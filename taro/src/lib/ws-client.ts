import Taro from '@tarojs/taro';

import { CONFIG } from './config';

function getWsUrl(): string {
  return CONFIG.WS_URL || 'ws://localhost:3000/ws';
}

interface StreamCallbacks {
  onDelta: (text: string) => void;
  onDone: () => void;
  onError: (msg: string) => void;
}

let socket: any = null;
let currentId = '';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export async function wsStream(
  type: string,
  payload: any,
  callbacks: StreamCallbacks,
): Promise<void> {
  closeSocket();

  const id = generateId();
  currentId = id;
  let buffer = '';

  const task = await Taro.connectSocket({ url: getWsUrl() });
  socket = task;

  task.onOpen(() => {
    task.send({ data: JSON.stringify({ type, payload, id }) });
  });

  task.onMessage((res: any) => {
    buffer += res.data as string;
    const lines = buffer.split('\n');
    for (let i = 0; i < lines.length - 1; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      try {
        const msg = JSON.parse(line);
        if (msg.type === 'delta' && msg.id === id) {
          callbacks.onDelta(msg.text);
        } else if (msg.type === 'done' && msg.id === id) {
          callbacks.onDone();
          closeSocket();
        } else if (msg.type === 'error' && msg.id === id) {
          callbacks.onError(msg.message);
          closeSocket();
        }
      } catch {}
    }
    buffer = lines[lines.length - 1];
  });

  task.onError(() => {
    callbacks.onError('连接失败');
    closeSocket();
  });

  task.onClose(() => {
    if (currentId === id) {
      callbacks.onDone();
    }
  });
}

function closeSocket() {
  if (socket) {
    try { socket.close(); } catch {}
    socket = null;
  }
}
