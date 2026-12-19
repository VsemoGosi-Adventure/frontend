import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import type { Coordinates, Meeting, MeetingId } from '../api/types';
import CoffeeMarker from '../../assets/figma/mobile/marker-coffee.svg';
import GamesMarker from '../../assets/figma/mobile/marker-games.svg';
import JazzMarker from '../../assets/figma/mobile/marker-jazz.svg';
import LocationMarker from '../../assets/figma/mobile/marker-location.svg';

export type NearbyMapProps = {
  center: Coordinates;
  meetings: readonly Meeting[];
  onMeeting: (id: MeetingId) => void;
  onLocation: () => void;
};

export const meetingMarkerIcons: Record<string, typeof CoffeeMarker | undefined> = {
  coffee: CoffeeMarker, games: GamesMarker, jazz: JazzMarker,
};

export function NearbyMapFrame({ children, onLocation }: { children: ReactNode; onLocation: () => void }) {
  return (
    <View className="relative min-h-[225px] w-full overflow-hidden rounded-[20px] bg-map aspect-[350/264]">
      {children}
      <Pressable accessibilityRole="button" accessibilityLabel="Моё местоположение" onPress={onLocation}
        className="absolute bottom-5 right-3.5 h-12 w-12 items-center justify-center rounded-input focus-visible:border focus-visible:border-green">
        <LocationMarker />
      </Pressable>
    </View>
  );
}
