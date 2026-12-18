import type { NavigatorScreenParams } from '@react-navigation/native';
import type { MeetingId } from '../api/types';

export type MainTabParamList = {
  Explore: undefined;
  Chats: undefined;
  Notifications: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Welcome: undefined;
  Register: undefined;
  Login: undefined;
  OnboardingName: undefined;
  OnboardingBio: undefined;
  OnboardingInterests: undefined;
  AvatarPicker: { from: 'onboarding' | 'profile' };
  LocationPermission: undefined;
  District: { onboarding?: boolean } | undefined;
  Search: undefined;
  Filters: undefined;
  EditProfile: undefined;
  EditInterests: undefined;
  LocationSettings: undefined;
  NotificationSettings: undefined;
  Logout: undefined;
  Main: NavigatorScreenParams<MainTabParamList> | undefined;
  MeetingOpen: { id: MeetingId } | undefined;
  MeetingConfirmed: { id: MeetingId } | undefined;
  MeetingProtected: undefined;
  MeetingChat: { id: MeetingId } | undefined;
  LeaveMeeting: { id: MeetingId };
  PingCreate: { id: MeetingId } | undefined;
  PingReview: { id: MeetingId; radius: 500 | 1000; message: string };
  PingSent: { id: MeetingId; radius: 500 | 1000; endsAt: number };
};
