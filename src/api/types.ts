export type MeetingId = 'coffee' | 'games' | 'jazz';
export type District = 'Чистые пруды' | 'Покровка';
export type Radius = 1 | 3 | 10;

export interface Meeting {
  id: MeetingId;
  category: string;
  time: string;
  title: string;
  area: string;
  approximateLocation: { latitude: number; longitude: number };
  distance: string;
  distanceKm: number;
  host: string;
  access: 'joined' | 'request' | 'open';
  participants: number;
  capacity: number;
}

export interface EventChat {
  id: MeetingId;
  title: string;
  latestMessage: string;
  latestTime: string;
  unread: number;
  archived: boolean;
}

export interface ChatMessage {
  id: string;
  author: string;
  text: string;
  time: string;
  mine?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  read: boolean;
  period: 'today' | 'earlier';
  kind: 'ping' | 'reminder' | 'chat' | 'meeting' | 'ended';
  meetingId: MeetingId;
}

export interface Profile {
  username: string;
  email: string;
  name: string;
  bio: string;
  avatar: string | null;
  interests: Interest[];
}

export interface Interest {
  id: number;
  name: string;
}

export type ProfileChanges = Partial<Pick<Profile, 'name' | 'bio' | 'avatar'>> & { interestIds?: number[] };
export type Credentials = Pick<Profile, 'email'> & { password: string };
export type Registration = Credentials & Pick<Profile, 'username'>;
export type AccountResult =
  | { ok: true; profile: Profile }
  | { ok: false; reason: 'email-taken' | 'username-taken' | 'invalid-credentials' | 'invalid-input' };

export interface AdventureApi {
  register(input: Registration): Promise<AccountResult>;
  login(input: Credentials): Promise<AccountResult>;
  logout(): Promise<void>;
  getProfile(username: string): Promise<Profile>;
  getInterestCatalog(): Promise<Interest[]>;
  updateProfile(username: string, changes: ProfileChanges): Promise<Profile>;
  getMeetings(): Promise<Meeting[]>;
  getChats(): Promise<EventChat[]>;
  getMessages(meeting: MeetingId): Promise<ChatMessage[]>;
  sendMessage(meeting: MeetingId, text: string): Promise<ChatMessage>;
  getNotifications(): Promise<NotificationItem[]>;
  markNotificationRead(id: string): Promise<void>;
}
