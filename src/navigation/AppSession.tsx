import { createContext, useContext, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { adventureApi } from '../api';
import type { District, MeetingId, Profile, ProfileChanges, Radius } from '../api/types';

export const interests = ['Кофе', 'Настолки', 'Прогулки', 'Спорт', 'Музыка', 'Кино', 'Книги', 'Выставки'];

export type Filters = { categories: string[]; radius: Radius; sort: 'nearby' | 'time' };

export const defaultFilters: Filters = { categories: [], radius: 3, sort: 'nearby' };

interface Session {
  profile: Profile | null;
  setProfile: (profile: Profile | null) => void;
  saveProfile: (changes: ProfileChanges) => Promise<void>;
  avatarDraft: string | null | undefined;
  setAvatarDraft: (value: string | null | undefined) => void;
  district: District;
  setDistrict: (district: District) => void;
  filters: Filters;
  setFilters: (filters: Filters) => void;
  locationAllowed: boolean;
  setLocationAllowed: (allowed: boolean) => void;
  joined: MeetingId[];
  setJoined: Dispatch<SetStateAction<MeetingId[]>>;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [avatarDraft, setAvatarDraft] = useState<string | null | undefined>();
  const [district, setDistrict] = useState<District>('Чистые пруды');
  const [filters, setFilters] = useState(defaultFilters);
  const [locationAllowed, setLocationAllowed] = useState(false);
  const [joined, setJoined] = useState<MeetingId[]>([]);

  function setProfile(value: Profile | null) {
    setAvatarDraft(undefined);
    setJoined([]);
    setProfileState(value);
  }

  async function saveProfile(changes: ProfileChanges) {
    if (!profile) throw new Error('Войдите в аккаунт');
    const updated = await adventureApi.updateProfile(profile.username, changes);
    setProfileState((current) => current?.username === updated.username ? updated : current);
  }

  return (
    <SessionContext.Provider value={{
      profile, setProfile, saveProfile, avatarDraft, setAvatarDraft, district, setDistrict,
      filters, setFilters, locationAllowed, setLocationAllowed, joined, setJoined,
    }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error('SessionProvider is missing');
  return value;
}
