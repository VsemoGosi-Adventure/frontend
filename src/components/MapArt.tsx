import { Pressable, Text, View } from 'react-native';
import type { MeetingId } from '../api/types';
import Streets from '../../assets/figma/mobile/map-streets.svg';
import WelcomeArt from '../../assets/figma/mobile/welcome-art.svg';
import LocationArt from '../../assets/figma/mobile/location-art.svg';
import LocationOverlay from '../../assets/figma/mobile/location-overlay.svg';
import DistrictArt from '../../assets/figma/mobile/district-art.svg';
import Zone from '../../assets/figma/mobile/zone.svg';
import CoffeeMarker from '../../assets/figma/mobile/marker-coffee.svg';
import GamesMarker from '../../assets/figma/mobile/marker-games.svg';
import JazzMarker from '../../assets/figma/mobile/marker-jazz.svg';
import LocationMarker from '../../assets/figma/mobile/marker-location.svg';

export function AreaIllustration({ variant }: { variant: 'welcome' | 'location' | 'district' }) {
  const Art = { welcome: WelcomeArt, location: LocationArt, district: DistrictArt }[variant];
  const aspect = { welcome: 'aspect-[350/240]', location: 'aspect-[350/255]', district: 'aspect-[350/224]' }[variant];
  return <View accessibilityRole="image" accessibilityLabel="Иллюстрация районов Москвы"
    className={'relative w-full overflow-hidden rounded-[20px] bg-map ' + aspect}>
    <Art width="100%" height="100%" />
    {variant === 'location' ? <View className="absolute inset-0 items-center justify-center"><LocationOverlay /></View> : null}
  </View>;
}

const markers = [
  { id: 'coffee', Icon: CoffeeMarker, position: 'left-[41.4%] top-[32.2%]', label: 'Кофе без планов' },
  { id: 'games', Icon: GamesMarker, position: 'left-[16%] top-[50.4%]', label: 'Настолки после работы' },
  { id: 'jazz', Icon: JazzMarker, position: 'left-[72%] top-[38.6%]', label: 'Джаз во дворе' },
] as const;

export function NearbyMap({ meetings, onMeeting, onLocation }: {
  meetings: readonly MeetingId[]; onMeeting: (id: MeetingId) => void; onLocation: () => void;
}) {
  return (
    <View className="relative min-h-[225px] w-full overflow-hidden rounded-[20px] bg-map aspect-[350/264]">
      <Streets width="100%" height="100%" preserveAspectRatio="none" />
      <Text className="absolute left-[56%] top-[9.5%] font-medium text-[11px] text-green">Чистые пруды</Text>
      <Text className="absolute left-[67%] top-[70%] font-sans text-[11px] text-muted">Покровка</Text>
      <Text className="absolute left-[10%] top-[44%] font-sans text-[11px] text-muted">Мясницкая</Text>
      {meetings.includes('coffee') ? <View pointerEvents="none" className="absolute left-[33.7%] top-[22%]"><Zone /></View> : null}
      {markers.filter(({ id }) => meetings.includes(id)).map(({ id, Icon, position, label }) => (
        <Pressable key={id} accessibilityRole="button" accessibilityLabel={'Открыть встречу «' + label + '»'} onPress={() => onMeeting(id)}
          className={'absolute h-12 w-12 items-center justify-center rounded-input focus-visible:border focus-visible:border-green ' + position}>
          <Icon />
        </Pressable>
      ))}
      <Pressable accessibilityRole="button" accessibilityLabel="Моё местоположение" onPress={onLocation}
        className="absolute bottom-5 right-3.5 h-12 w-12 items-center justify-center rounded-input focus-visible:border focus-visible:border-green">
        <LocationMarker />
      </Pressable>
    </View>
  );
}
