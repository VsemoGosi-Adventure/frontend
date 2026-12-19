import { useRef } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { meetingMarkerIcons, NearbyMapFrame, type NearbyMapProps } from './NearbyMap.shared';

const zoom = { latitudeDelta: 0.035, longitudeDelta: 0.05 };

export function NearbyMap({ center, userPosition, meetings, onMeeting, onLocation }: NearbyMapProps) {
  const map = useRef<MapView>(null);
  const latestPosition = useRef<NearbyMapProps['userPosition']>(null);

  function showLocation() {
    if (!userPosition) { onLocation(); return; }
    map.current?.animateToRegion({ ...(latestPosition.current ?? userPosition), ...zoom });
  }

  return (
    <NearbyMapFrame onLocation={showLocation} hasPosition={!!userPosition}>
      <MapView ref={map} key={center.latitude + ',' + center.longitude}
        style={StyleSheet.absoluteFill}
        initialRegion={{ ...center, ...zoom }}
        showsUserLocation={!!userPosition}
        showsMyLocationButton={false}
        onUserLocationChange={({ nativeEvent: { coordinate } }) => {
          if (coordinate) latestPosition.current = coordinate;
        }}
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
