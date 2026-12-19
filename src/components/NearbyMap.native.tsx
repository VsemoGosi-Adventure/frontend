import { StyleSheet } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { meetingMarkerIcons, NearbyMapFrame, type NearbyMapProps } from './NearbyMap.shared';

export function NearbyMap({ center, meetings, onMeeting, onLocation }: NearbyMapProps) {
  return (
    <NearbyMapFrame onLocation={onLocation}>
      <MapView key={center.latitude + ',' + center.longitude}
        style={StyleSheet.absoluteFill}
        initialRegion={{ ...center, latitudeDelta: 0.035, longitudeDelta: 0.05 }}
        moveOnMarkerPress={false}>
        {meetings.map(({ id, title, approximateLocation }) => {
          if (!approximateLocation) return null;
          const Icon = meetingMarkerIcons[id];
          return (
            <Marker key={id} identifier={id} coordinate={approximateLocation} title={title}
              accessibilityLabel={'Открыть встречу «' + title + '»'} onPress={() => onMeeting(id)}>
              {Icon ? <Icon /> : undefined}
            </Marker>
          );
        })}
      </MapView>
    </NearbyMapFrame>
  );
}
