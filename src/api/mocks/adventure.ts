import type { AdventureApi, ChatMessage, EventChat, Meeting, MeetingId, NotificationItem, Profile } from '../types';

const meetings: Meeting[] = [
  { id: 'coffee', category: 'Кофе', time: '18:30', title: 'Кофе без планов', area: 'Чистые пруды', distance: '7 мин', distanceKm: 0.6, host: 'Аня', access: 'joined', participants: 4, capacity: 6,
    approximateLocation: { latitude: 55.7602, longitude: 37.6438 } },
  { id: 'games', category: 'Настолки', time: '19:00', title: 'Настолки после работы', area: 'Покровка', distance: '12 мин', distanceKm: 1.4, host: 'Марк', access: 'request', participants: 5, capacity: 8,
    approximateLocation: { latitude: 55.7578, longitude: 37.6496 } },
  { id: 'jazz', category: 'Музыка', time: '19:30', title: 'Джаз во дворе', area: 'Басманный район', distance: '15 мин', distanceKm: 2, host: 'Лена', access: 'open', participants: 1, capacity: 6,
    approximateLocation: { latitude: 55.763, longitude: 37.653 } },
];

const conversations: Record<MeetingId, ChatMessage[]> = {
  coffee: [
    { id: 'coffee-1', author: 'Аня', text: 'Я уже у окна. На столе зелёный блокнот.', time: '18:08' },
    { id: 'coffee-2', author: 'Марк', text: 'Буду через пять минут', time: '18:10' },
    { id: 'coffee-3', author: 'Вы', text: 'Иду, скоро буду', time: '18:12', mine: true },
  ],
  games: [
    { id: 'games-1', author: 'Аня', text: 'Начинаем в семь, игры уже на столе', time: '18:08' },
    { id: 'games-2', author: 'Марк', text: 'Буду через пять минут', time: '18:10' },
    { id: 'games-3', author: 'Вы', text: 'Иду, скоро буду', time: '18:12', mine: true },
  ],
  jazz: [{ id: 'jazz-1', author: 'Аня', text: 'Спасибо за вечер, было здорово', time: '21:09' }],
};

const notifications: NotificationItem[] = [
  { id: 'ping', title: 'Пинг рядом', description: 'В 500 м собираются на кофе · 2 места', read: false, period: 'today', kind: 'ping', meetingId: 'coffee' },
  { id: 'reminder', title: 'Встреча скоро начнётся', description: 'Кофе без планов · через 18 мин', read: false, period: 'today', kind: 'reminder', meetingId: 'coffee' },
  { id: 'chat', title: 'Новое сообщение', description: 'Аня в чате «Кофе без планов»', read: true, period: 'today', kind: 'chat', meetingId: 'coffee' },
  { id: 'meeting', title: 'Новая встреча рядом', description: 'Настолки после работы · Покровка', read: true, period: 'earlier', kind: 'meeting', meetingId: 'games' },
  { id: 'ended', title: 'Пинг завершился', description: 'Открыть карточку и проверить места', read: true, period: 'earlier', kind: 'ended', meetingId: 'coffee' },
];

const interestCatalog = ['Кофе', 'Настолки', 'Прогулки', 'Спорт', 'Музыка', 'Кино', 'Книги', 'Выставки']
  .map((name, index) => ({ id: index + 1, name }));

const demo: Profile = {
  username: 'masha', email: 'masha@example.ru', name: 'Маша',
  bio: 'Люблю настолки и долгие прогулки', avatar: 'demo', interests: interestCatalog.filter(({ id }) => [1, 2, 5].includes(id)),
};
const accounts = new Map([[demo.username, { profile: demo, password: 'avantura-demo' }]]);
const participation = new Set<MeetingId>();
const leftMeetings = new Set<MeetingId>();
const unread = new Set<MeetingId>(['coffee']);
let messageSequence = 0;
const delay = () => new Promise<void>((resolve) => setTimeout(resolve, 180));
const copyProfile = (profile: Profile) => ({ ...profile, interests: [...profile.interests] });

export const mockAdventureApi: AdventureApi = {
  async register({ username, email, password }) {
    await delay();
    if ([...accounts.values()].some(({ profile }) => profile.email === email)) return { ok: false, reason: 'email-taken' };
    if (accounts.has(username)) return { ok: false, reason: 'username-taken' };
    const profile: Profile = { username, email, name: '', bio: '', avatar: null, interests: [] };
    accounts.set(username, { profile, password });
    return { ok: true, profile: copyProfile(profile) };
  },
  async login({ email, password }) {
    await delay();
    const account = [...accounts.values()].find((item) => item.profile.email === email && item.password === password);
    return account ? { ok: true, profile: copyProfile(account.profile) } : { ok: false, reason: 'invalid-credentials' };
  },
  async logout() {},
  async getProfile(username) {
    await delay();
    const account = accounts.get(username);
    if (!account) throw new Error('Профиль недоступен');
    return copyProfile(account.profile);
  },
  async getInterestCatalog() {
    await delay();
    return [...interestCatalog];
  },
  async updateProfile(username, { interestIds, ...changes }) {
    await delay();
    const account = accounts.get(username);
    if (!account) throw new Error('Профиль недоступен');
    const interests = interestIds ? interestCatalog.filter(({ id }) => interestIds.includes(id)) : account.profile.interests;
    account.profile = copyProfile({ ...account.profile, ...changes, interests });
    return copyProfile(account.profile);
  },
  async getMeetings() {
    await delay();
    return meetings.map((meeting) => ({ ...meeting }));
  },
  async setProfileLocation() {},
  async getMeeting(id) {
    const meeting = meetings.find((item) => item.id === id);
    if (!meeting) return null;
    return { ...meeting, access: leftMeetings.has(id) ? 'open' : participation.has(id) ? 'joined' : meeting.access,
      archived: id === 'jazz' };
  },
  async joinMeeting(id) { leftMeetings.delete(id); participation.add(id); },
  async leaveMeeting(id) { participation.delete(id); leftMeetings.add(id); },
  async createPing() { return Date.now() + 15 * 60 * 1000; },
  async getNearbyPings() { return []; },
  async getChats() {
    await delay();
    return meetings.flatMap<EventChat>((meeting) => {
      const latest = conversations[meeting.id].at(-1);
      return latest ? [{
        id: meeting.id, title: meeting.title, latestMessage: latest.author + ': ' + latest.text,
        latestTime: latest.time, unread: Number(unread.has(meeting.id)), archived: meeting.id === 'jazz',
      }] : [];
    });
  },
  async getMessages(meeting) {
    await delay();
    unread.delete(meeting);
    return conversations[meeting].map((message) => ({ ...message }));
  },
  async sendMessage(meeting, text) {
    await delay();
    if (meeting === 'jazz') throw new Error('Чат доступен только для чтения');
    const message = {
      id: 'sent-' + (++messageSequence), author: 'Вы', mine: true, text,
      time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
    };
    conversations[meeting].push(message);
    return { ...message };
  },
  subscribeToMessages() { return () => {}; },
  async getNotifications() {
    await delay();
    return notifications.map((item) => ({ ...item }));
  },
  async getUnreadCount() { return notifications.filter((item) => !item.read).length; },
  subscribeToNotifications() { return () => {}; },
  async markNotificationRead(id) {
    await delay();
    const item = notifications.find((notice) => notice.id === id);
    if (item) item.read = true;
  },
};
