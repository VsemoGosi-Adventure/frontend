import { Pressable, Text, View } from 'react-native';
import Streets from '../../assets/figma/mobile/map-streets.svg';
import Zone from '../../assets/figma/mobile/zone.svg';
import { meetingMarkerIcons, NearbyMapFrame, type NearbyMapProps } from './NearbyMap.shared';

const markerPositions = {
  coffee: 'left-[41.4%] top-[32.2%]',
  games: 'left-[16%] top-[50.4%]',
  jazz: 'left-[72%] top-[38.6%]',
};

export function NearbyMap({ meetings, onMeeting, onLocation }: NearbyMapProps) {
  return (
    <NearbyMapFrame onLocation={onLocation}>
      <Streets width="100%" height="100%" preserveAspectRatio="none" />
      <Text className="absolute left-[56%] top-[9.5%] font-medium text-[11px] text-green">Чистые пруды</Text>
      <Text className="absolute left-[67%] top-[70%] font-sans text-[11px] text-muted">Покровка</Text>
      <Text className="absolute left-[10%] top-[44%] font-sans text-[11px] text-muted">Мясницкая</Text>
      {meetings.some(({ id }) => id === 'coffee') ?
        <View pointerEvents="none" className="absolute left-[33.7%] top-[22%]"><Zone /></View> : null}
      {meetings.map(({ id, title }) => {
        const Icon = meetingMarkerIcons[id];
        return (
          <Pressable key={id} accessibilityRole="button" accessibilityLabel={'Открыть встречу «' + title + '»'}
            onPress={() => onMeeting(id)}
            className={'absolute h-12 w-12 items-center justify-center rounded-input focus-visible:border focus-visible:border-green ' + markerPositions[id]}>
            <Icon />
          </Pressable>
        );
      })}
    </NearbyMapFrame>
  );
}
