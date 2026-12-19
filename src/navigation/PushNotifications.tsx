import type { MeetingId } from '../api/types';

export interface PushNotificationsProps {
  ready: boolean;
  onOpenMeeting: (id: MeetingId) => void;
}

export function PushNotifications(_props: PushNotificationsProps) {
  return null;
}
