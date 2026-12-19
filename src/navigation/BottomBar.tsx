import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { MainTabParamList } from './types';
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

export type MainTab = keyof MainTabParamList;

export function BottomBar({ activeTab, onSelect }: { activeTab?: string; onSelect: (tab: MainTab) => void }) {
  return (
    <SafeAreaView edges={['bottom']} className="bg-white web:pb-3">
      <View accessibilityRole="tablist" className="min-h-[58px] flex-row gap-1 px-2 py-1.5">
        {(Object.keys(tabs) as MainTab[]).map((name) => {
          const tab = tabs[name];
          const active = activeTab === name;
          const Icon = active ? tab.active : tab.inactive;

          return (
            <Pressable key={name} accessibilityRole="tab" aria-selected={active} accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label} onPress={() => onSelect(name)}
              className="min-w-0 flex-1 items-center justify-center gap-[3px] rounded-input focus-visible:bg-soft web:focus-visible:ring-2 web:focus-visible:ring-green">
              <View className={'h-7 w-12 items-center justify-center rounded-xl ' + (active ? 'bg-lime' : '')}><Icon /></View>
              <Text numberOfLines={1} className={'text-center text-[11px] leading-[15px] ' + (active ? 'font-bold text-ink' : 'font-sans text-muted')}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}
