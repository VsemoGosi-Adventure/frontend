import { View } from 'react-native';
import WelcomeArt from '../../assets/figma/mobile/welcome-art.svg';
import LocationArt from '../../assets/figma/mobile/location-art.svg';
import LocationOverlay from '../../assets/figma/mobile/location-overlay.svg';
import DistrictArt from '../../assets/figma/mobile/district-art.svg';

export function AreaIllustration({ variant }: { variant: 'welcome' | 'location' | 'district' }) {
  const Art = { welcome: WelcomeArt, location: LocationArt, district: DistrictArt }[variant];
  const aspect = { welcome: 'aspect-[350/240]', location: 'aspect-[350/255]', district: 'aspect-[350/224]' }[variant];
  return <View accessibilityRole="image" accessibilityLabel="Иллюстрация районов Москвы"
    className={'relative w-full overflow-hidden rounded-[20px] bg-map ' + aspect}>
    <Art width="100%" height="100%" />
    {variant === 'location' ? <View className="absolute inset-0 items-center justify-center"><LocationOverlay /></View> : null}
  </View>;
}
