import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { adventureApi } from '../api';
import type { Coordinates, District, Profile, ProfileChanges, Radius } from '../api/types';

export type Filters = { categories: string[]; interests: string[]; radius: Radius; sort: 'nearby' | 'time' };

export const defaultFilters: Filters = { categories: [], interests: [], radius: 3, sort: 'nearby' };

interface Session {
  profile: Profile | null;
  setProfile: (profile: Profile | null) => void;
  saveProfile: (changes: ProfileChanges) => Promise<void>;
  avatarDraft: string | null | undefined;
  setAvatarDraft: (value: string | null | undefined) => void;
  district: District;
  setDistrict: (district: District) => void;
  position: Coordinates | null;
  setPosition: (position: Coordinates | null) => void;
  filters: Filters;
  setFilters: (filters: Filters) => void;
  locationAllowed: boolean | null;
  setLocationAllowed: (allowed: boolean) => void;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [avatarDraft, setAvatarDraft] = useState<string | null | undefined>();
  const [district, setDistrict] = useState<District>('Чистые пруды');
  const [position, setPosition] = useState<Coordinates | null>(null);
  const [filters, setFilters] = useState(defaultFilters);
  const [locationAllowed, setLocationAllowed] = useState<boolean | null>(null);

  function setProfile(value: Profile | null) {
    setAvatarDraft(undefined);
    setPosition(null);
    setProfileState(value);
  }

  async function saveProfile(changes: ProfileChanges) {
    if (!profile) throw new Error('Войдите в аккаунт');
    const updated = await adventureApi.updateProfile(profile.username, changes);
    setProfileState((current) => current?.username === updated.username ? updated : current);
  }

  return (
    <SessionContext.Provider value={{
      profile, setProfile, saveProfile, avatarDraft, setAvatarDraft, district, setDistrict, position, setPosition,
      filters, setFilters, locationAllowed, setLocationAllowed,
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
