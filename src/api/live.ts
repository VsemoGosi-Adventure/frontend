import { ApiError, type createPersonalApi } from './personal';
import type { AdventureApi, ChatMessage, Meeting, NearbyQuery, NotificationItem } from './types';

type Transport = ReturnType<typeof createPersonalApi>;
type LiveApi = Omit<AdventureApi, keyof Transport['personal']>;
type Json = Record<string, unknown>;

function object(value: unknown): Json {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('Некорректный ответ API');
  return value as Json;
}

function array(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error('Некорректный список API');
  return value;
}

function string(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Некорректное поле API');
  return value;
}

function date(value: unknown) {
  const parsed = new Date(string(value));
  if (!Number.isFinite(parsed.getTime())) throw new Error('Некорректная дата API');
  return parsed;
}

const clock = (value: Date) => value.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const eventPath = (id: string) => '/api/events/' + encodeURIComponent(id);
const chatPath = (id: string) => '/api/v1/chats/' + encodeURIComponent(id);
const notices = '/api/v1/notifications';

function readMeeting(value: unknown): Meeting {
  const item = object(value);
  const starts = date(item.starts_at);
  const distance = typeof item.distance_meters === 'number' ? item.distance_meters : 0;
  return {
    id: string(item.id),
    title: string(item.title),
    description: typeof item.description === 'string' ? item.description : undefined,
    category: typeof item.category === 'string' && item.category ? item.category : 'Без категории',
    interestMatches: typeof item.interest_matches === 'number' ? item.interest_matches : 0,
    time: clock(starts),
    date: starts.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }),
    startsAt: starts.getTime(),
    endsAt: typeof item.ends_at === 'string' ? date(item.ends_at).getTime() : undefined,
    area: typeof item.location_name === 'string' ? item.location_name : '',
    address: typeof item.address === 'string' ? item.address : undefined,
    approximateLocation: typeof item.latitude === 'number' && typeof item.longitude === 'number'
      ? { latitude: item.latitude, longitude: item.longitude } : undefined,
    distance: distance >= 1000 ? (distance / 1000).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' км' : distance + ' м',
    distanceKm: distance / 1000,
    host: '',
    access: item.is_participant === true ? 'joined' : 'open',
    participants: typeof item.current_members === 'number' ? item.current_members : 0,
    capacity: typeof item.max_participants === 'number' ? item.max_participants : null,
    archived: item.status === 'cancelled' || item.status === 'finished' ||
      (typeof item.ends_at === 'string' && date(item.ends_at).getTime() < Date.now()),
  };
}

function geoQuery({ latitude, longitude, radius }: NearbyQuery) {
  return '?lat=' + latitude + '&lng=' + longitude + '&radius=' + radius * 1000 + '&limit=100';
}

function readNotification(value: unknown): NotificationItem {
  const item = object(value);
  const kinds: Record<string, NotificationItem['kind']> = {
    nearby_ping: 'ping', nearby_event: 'meeting', event_reminder: 'reminder', chat_message: 'chat',
  };
  return {
    id: string(item.id),
    title: string(item.title),
    description: string(item.body),
    read: item.is_read === true,
    period: date(item.created_at).toDateString() === new Date().toDateString() ? 'today' : 'earlier',
    kind: kinds[string(item.type)] ?? 'meeting',
    meetingId: string(object(item.payload).event_id),
  };
}

export function createLiveApi(transport: Transport): LiveApi {
  const { call, connect, identity } = transport;
  const chatSockets = new Map<string, WebSocket>();
  let sequence = 0;

  function readMessage(value: unknown): ChatMessage {
    const item = object(value);
    const mine = item.user_id === identity();
    return {
      id: string(item.id), mine, author: mine ? 'Вы' : string(item.sender_username),
      text: string(item.body), time: clock(date(item.created_at)),
    };
  }

  function subscribe(path: string, receive: (event: Json) => void, reload: () => void, chatId?: string) {
    let active = true;
    let socket: WebSocket | undefined;
    let retry: ReturnType<typeof setTimeout>;
    let delay = 1000;
    const schedule = () => {
      if (!active) return;
      retry = setTimeout(open, delay);
      delay = Math.min(delay * 2, 15_000);
    };
    async function open() {
      try {
        const next = await connect(path);
        if (!active) { next.close(); return; }
        socket = next;
        next.onopen = () => {
          if (!active) return;
          delay = 1000;
          if (chatId) chatSockets.set(chatId, next);
          reload();
        };
        next.onmessage = ({ data }) => {
          if (!active || typeof data !== 'string') return;
          try { receive(object(JSON.parse(data))); } catch { /* Invalid realtime payload. */ }
        };
        next.onclose = () => {
          if (chatId && chatSockets.get(chatId) === next) chatSockets.delete(chatId);
          schedule();
        };
      } catch {
        schedule();
      }
    }
    void open();
    return () => {
      active = false;
      clearTimeout(retry);
      if (chatId && chatSockets.get(chatId) === socket) chatSockets.delete(chatId);
      socket?.close();
    };
  }

  async function getMessages(id: string) {
    const page = object(await call(chatPath(id) + '/messages'));
    return array(page.messages).map(readMessage).reverse();
  }

  return {
    async getMeetings(query) {
      const params = new URLSearchParams(geoQuery(query));
      for (const category of query.categories ?? []) params.append('category', category);
      for (const interest of query.interests ?? []) params.append('interest', interest);
      for (const interest of query.filterInterests ?? []) params.append('filter_interest', interest);
      if (query.sort) params.set('sort', query.sort);
      return array(await call('/api/events/nearby?' + params.toString(), 'GET', undefined, true)).map(readMeeting);
    },
    async getMeeting(id) {
      try {
        return readMeeting(await call(eventPath(id), 'GET', undefined, true));
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    async joinMeeting(id) { await call(eventPath(id) + '/join', 'POST'); },
    async leaveMeeting(id) { await call(eventPath(id) + '/leave', 'POST'); },
    async createPing(id, radius, message) {
      const ping = object(await call(eventPath(id) + '/ping', 'POST', { radius_meters: radius, message }));
      return date(ping.expires_at).getTime();
    },
    async getNearbyPings(query) {
      return array(await call('/api/events/pings/nearby' + geoQuery(query))).map((row) => {
        const ping = object(row);
        return { id: string(ping.id), meetingId: string(ping.event_id), title: string(ping.event_title),
          message: string(ping.message), endsAt: date(ping.expires_at).getTime() };
      });
    },
    async getChats() {
      const events = array(await call('/api/events/my?limit=100')).map(readMeeting);
      return Promise.all(events.map(async (event) => {
        const result = object(await call(chatPath(event.id) + '/messages?limit=1'));
        const latest = array(result.messages).map(readMessage)[0];
        return { id: event.id, title: event.title, archived: event.archived ?? false, unread: 0,
          latestMessage: latest?.text ?? 'Сообщений пока нет', latestTime: latest?.time ?? '' };
      }));
    },
    getMessages,
    sendMessage(id, text) {
      const socket = chatSockets.get(id);
      if (!socket || socket.readyState !== WebSocket.OPEN) return Promise.reject(new Error('Чат подключается'));
      const requestId = Date.now().toString(36) + '-' + (++sequence).toString(36);
      return new Promise((resolve, reject) => {
        const finish = (error?: Error, message?: ChatMessage) => {
          clearTimeout(timeout);
          socket.removeEventListener('message', onMessage);
          socket.removeEventListener('close', onClose);
          if (error || !message) reject(error ?? new Error('Нет подтверждения'));
          else resolve(message);
        };
        const onClose = () => finish(new Error('Соединение прервано'));
        const onMessage = ({ data }: MessageEvent) => {
          if (typeof data !== 'string') return;
          try {
            const event = object(JSON.parse(data));
            if (event.client_message_id !== requestId || event.user_id !== identity()) return;
            finish(undefined, readMessage(event));
          } catch { /* Ignore unrelated frames. */ }
        };
        const timeout = setTimeout(onClose, 10_000);
        socket.addEventListener('message', onMessage);
        socket.addEventListener('close', onClose);
        try { socket.send(JSON.stringify({ type: 'text', body: text, client_message_id: requestId })); }
        catch { onClose(); }
      });
    },
    subscribeToMessages(id, receive, reload) {
      return subscribe(chatPath(id) + '/ws', (event) => {
        if (event.event_type === 'message.new') receive(readMessage(event));
      }, reload, id);
    },
    async getNotifications() {
      return array(object(await call(notices + '?limit=100')).items).map(readNotification);
    },
    async getUnreadCount() {
      const { unread_count } = object(await call(notices + '/unread-count'));
      if (typeof unread_count !== 'number') throw new Error('Некорректный счётчик');
      return unread_count;
    },
    async markNotificationRead(id) { await call(notices + '/' + encodeURIComponent(id) + '/read', 'PATCH'); },
    subscribeToNotifications(reload) {
      return subscribe(notices + '/ws', () => reload(), reload);
    },
  };
}
