import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapActive from '../../assets/figma/mobile/ic_map_active.svg';
import MapDefault from '../../assets/figma/mobile/ic_map_default.svg';
import ChatActive from '../../assets/figma/mobile/ic_chats_active.svg';
import ChatDefault from '../../assets/figma/mobile/ic_chats_default.svg';
import BellActive from '../../assets/figma/mobile/ic_notifications_active.svg';
import BellDefault from '../../assets/figma/mobile/ic_notifications_default.svg';
import ProfileActive from '../../assets/figma/mobile/ic_profile_active.svg';
import ProfileDefault from '../../assets/figma/mobile/ic_profile_default.svg';

const tabs = {
  Explore: { label: 'Карта', active: MapActive, inactive: MapDefault },
  Chats: { label: 'Чаты', active: ChatActive, inactive: ChatDefault },
  Notifications: { label: 'Уведомления', active: BellActive, inactive: BellDefault },
  Profile: { label: 'Профиль', active: ProfileActive, inactive: ProfileDefault },
};

export function BottomBar({ state, navigation }: BottomTabBarProps) {
  return (
    <SafeAreaView edges={['bottom']} className="border-t border-line bg-white web:pb-6">
      <View accessibilityRole="tablist" className="h-[66px] flex-row gap-0.5 px-1 pt-2">
        {state.routes.map((route, index) => {
          const tab = tabs[route.name as keyof typeof tabs];
          const active = state.index === index;
          const Icon = active ? tab.active : tab.inactive;
          function select() {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!active && !event.defaultPrevented) navigation.navigate(route.name);
          }

          return (
            <Pressable key={route.key} accessibilityRole="tab" aria-selected={active} accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label} onPress={select}
              className="min-w-0 flex-1 items-center justify-center gap-[3px] rounded-input focus-visible:border focus-visible:border-green">
              <View className={'h-7 w-12 items-center justify-center rounded-xl ' + (active ? 'bg-lime' : '')}><Icon /></View>
              <Text numberOfLines={1} className={'text-center text-[11px] leading-[15px] ' + (active ? 'font-bold text-ink' : 'font-sans text-muted')}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}
