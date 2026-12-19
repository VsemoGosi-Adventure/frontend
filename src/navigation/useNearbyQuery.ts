import { useMemo } from 'react';
import type { Coordinates, District } from '../api/types';
import { useSession } from './AppSession';

export const districtCenters: Record<District, Coordinates> = {
  'Чистые пруды': { latitude: 55.7603, longitude: 37.6465 },
  'Покровка': { latitude: 55.759, longitude: 37.649 },
};

export function useNearbyQuery() {
  const { district, position, filters } = useSession();
  return useMemo(() => ({ ...(position ?? districtCenters[district]), radius: filters.radius }),
    [position, district, filters.radius]);
}
