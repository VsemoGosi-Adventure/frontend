import { Pressable, Text, View } from 'react-native';
import Streets from '../../assets/figma/mobile/map-streets.svg';
import Zone from '../../assets/figma/mobile/zone.svg';
import { meetingMarkerIcons, NearbyMapFrame, type NearbyMapProps } from './NearbyMap.shared';

const markerPositions: Record<string, string | undefined> = {
  coffee: 'left-[41.4%] top-[32.2%]',
  games: 'left-[16%] top-[50.4%]',
  jazz: 'left-[72%] top-[38.6%]',
};

export function NearbyMap({ center, userPosition, meetings, onMeeting, onLocation }: NearbyMapProps) {
  const live = meetings.some(({ id }) => !markerPositions[id]);
  return (
    <NearbyMapFrame onLocation={onLocation} hasPosition={false}>
      {live ? <Text className="absolute left-3 top-3 text-xs text-muted">Схема расположения встреч</Text> : <>
      <Streets width="100%" height="100%" preserveAspectRatio="none" />
      <Text className="absolute left-[56%] top-[9.5%] font-medium text-[11px] text-green">Чистые пруды</Text>
      <Text className="absolute left-[67%] top-[70%] font-sans text-[11px] text-muted">Покровка</Text>
      <Text className="absolute left-[10%] top-[44%] font-sans text-[11px] text-muted">Мясницкая</Text>
      {meetings.some(({ id }) => id === 'coffee') ?
        <View pointerEvents="none" className="absolute left-[33.7%] top-[22%]"><Zone /></View> : null}
      </>}
      {meetings.map(({ id, title, approximateLocation }) => {
        const Icon = meetingMarkerIcons[id];
        const demoPosition = markerPositions[id];
        if (!demoPosition && !approximateLocation) return null;
        const latitudeOffset = (approximateLocation?.latitude ?? center.latitude) - center.latitude;
        const longitudeOffset = (approximateLocation?.longitude ?? center.longitude) - center.longitude;
        return (
          <Pressable key={id} accessibilityRole="button" accessibilityLabel={'Открыть встречу «' + title + '»'}
            onPress={() => onMeeting(id)}
            style={demoPosition ? undefined : { left: `${Math.max(3, Math.min(87, 45 + longitudeOffset * 500))}%`, top: `${Math.max(9, Math.min(83, 44 - latitudeOffset * 720))}%` }}
            className={'absolute h-12 w-12 items-center justify-center rounded-input web:focus-visible:ring-2 web:focus-visible:ring-green ' + (demoPosition ?? '')}>
            {Icon ? <Icon /> : <View className="h-5 w-5 rounded-full border-2 border-white bg-green" />}
          </Pressable>
        );
      })}
      {userPosition ? <View accessibilityRole="image" accessibilityLabel="Вы здесь" pointerEvents="none"
        className="absolute left-1/2 top-1/2 -ml-3 -mt-3 h-6 w-6 items-center justify-center rounded-full bg-white">
        <View className="h-4 w-4 rounded-full bg-blue-600" />
      </View> : null}
    </NearbyMapFrame>
  );
}
