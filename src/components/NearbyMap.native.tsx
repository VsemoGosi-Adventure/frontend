import { cssInterop } from 'nativewind';
import MapView, { Marker, type LatLng } from 'react-native-maps';
import type { District } from '../api/types';
import { meetingMarkerIcons, NearbyMapFrame, type NearbyMapProps } from './NearbyMap.shared';

const StyledMapView = cssInterop(MapView, { className: 'style' });

const districtCenters: Record<District, LatLng> = {
  'Чистые пруды': { latitude: 55.7603, longitude: 37.6465 },
  'Покровка': { latitude: 55.759, longitude: 37.649 },
};

export function NearbyMap({ district, meetings, onMeeting, onLocation }: NearbyMapProps) {
  return (
    <NearbyMapFrame onLocation={onLocation}>
      <StyledMapView key={district}
        className="absolute inset-0"
        initialRegion={{ ...districtCenters[district], latitudeDelta: 0.016, longitudeDelta: 0.022 }}
        loadingEnabled moveOnMarkerPress={false}>
        {meetings.map(({ id, title, approximateLocation }) => {
          const Icon = meetingMarkerIcons[id];
          return (
            <Marker key={id} identifier={id} coordinate={approximateLocation} title={title}
              accessibilityLabel={'Открыть встречу «' + title + '»'} onPress={() => onMeeting(id)}>
              <Icon />
            </Marker>
          );
        })}
      </StyledMapView>
    </NearbyMapFrame>
  );
}
