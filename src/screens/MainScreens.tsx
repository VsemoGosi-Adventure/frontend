import { useCallback, useState } from 'react';
import { AppState, Image, Platform, Pressable, Text, View } from 'react-native';
import { getCurrentPositionAsync, getForegroundPermissionsAsync } from 'expo-location';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { adventureApi } from '../api';
import type { EventChat, Meeting, MeetingId, NotificationItem } from '../api/types';
import { Action, ActionLink, Avatar, Choice, Feedback, Heading, IconButton, Paragraph, Row, Skeleton, StatusPanel } from '../components/MobileUI';
import { NearbyMap } from '../components/NearbyMap';
import { Screen } from '../components/ui';
import { useResource } from '../hooks/useResource';
import { useSession } from '../navigation/AppSession';
import { useNearbyQuery } from '../navigation/useNearbyQuery';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import Logo from '../../assets/figma/mobile/logo.svg';
import SearchIcon from '../../assets/figma/mobile/ic_search.svg';
import MapIcon from '../../assets/figma/mobile/map-tab.svg';
import ListIcon from '../../assets/figma/mobile/list-tab.svg';
import FiltersIcon from '../../assets/figma/mobile/filters-tab.svg';
import BellIcon from '../../assets/figma/mobile/ic_notifications_default.svg';
import ChatIcon from '../../assets/figma/mobile/row-chat.svg';
import AreaIcon from '../../assets/figma/mobile/row-map.svg';
import PingIcon from '../../assets/figma/mobile/ping.svg';
import ClockIcon from '../../assets/figma/mobile/clock.svg';
import EditIcon from '../../assets/figma/mobile/edit.svg';
import HeartIcon from '../../assets/figma/mobile/heart.svg';
import LocateIcon from '../../assets/figma/mobile/locate.svg';
import SettingsBell from '../../assets/figma/mobile/profile-bell.svg';
import LogoutIcon from '../../assets/figma/mobile/logout.svg';
import InfoIcon from '../../assets/figma/mobile/info.svg';
import Chevron from '../../assets/figma/mobile/chevron.svg';

type TabProps<T extends keyof MainTabParamList> = BottomTabScreenProps<MainTabParamList, T>;
type RootNav = NativeStackNavigationProp<RootStackParamList>;

export const meetingImages: Record<string, number | undefined> = {
  coffee: require('../../assets/figma/explore/meeting-image.jpg'),
  games: require('../../assets/figma/explore/meeting-image-2.jpg'),
  jazz: require('../../assets/figma/explore/meeting-image-3.jpg'),
};

const chatImages: Record<string, number | undefined> = {
  coffee: require('../../assets/figma/chats/asset.jpg'),
  games: require('../../assets/figma/chats/asset-2.jpg'),
  jazz: require('../../assets/figma/chats/asset-3.jpg'),
};

export function openMeeting(navigation: RootNav | undefined, id: MeetingId) {
  navigation?.navigate('MeetingOpen', { id });
}

function SectionTitle({ children }: { children: string }) {
  return <Text accessibilityRole="header" className="font-bold text-[21px] leading-7 text-ink">{children}</Text>;
}

export function GuestGate({ navigation, title }: { navigation?: RootNav; title: string }) {
  return <View className="gap-4">
    <StatusPanel title={title} description="Войдите или создайте аккаунт, чтобы пользоваться этим разделом." icon={<InfoIcon />} />
    <Action label="Войти" onPress={() => navigation?.navigate('Login')} />
    <Action label="Создать аккаунт" tone="secondary" onPress={() => navigation?.navigate('Register')} />
  </View>;
}

export function MeetingResult({ meeting, onPress }: { meeting: Meeting; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      className="min-h-[72px] flex-row items-center gap-3 rounded-card bg-white p-3 web:focus-visible:ring-2 web:focus-visible:ring-green">
      {meetingImages[meeting.id] ? <Image source={meetingImages[meeting.id]} className="!h-[52px] !w-11 rounded-[12px]" resizeMode="cover" /> : <AreaIcon />}
      <View className="min-w-0 flex-1 gap-1">
        <Text numberOfLines={1} className="font-bold text-[15px] leading-5 text-ink">{meeting.title}</Text>
        <Text className="font-sans text-[13px] leading-[17px] text-muted">{meeting.time} · {meeting.area} · {meeting.distance}</Text>
      </View>
      <Chevron />
    </Pressable>
  );
}

function FeaturedMeeting({ meeting, onPress }: { meeting: Meeting; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={meeting.title + ', ' + meeting.time} onPress={onPress}
      className="min-h-[137px] flex-row items-stretch gap-2 rounded-[20px] bg-green p-2.5 web:focus-visible:ring-2 web:focus-visible:ring-lime">
      <View className="min-w-0 flex-1 justify-between gap-1 py-1 pl-1">
        <Text className="font-medium text-xs leading-[17px] text-lime">{meeting.time}{meeting.id === 'coffee' ? '  /  через 18 мин' : ''}</Text>
        <Text className="font-bold text-2xl leading-[26px] text-white">{meeting.id === 'coffee' ? 'Кофе без\nпланов' : meeting.title}</Text>
        <Text className="font-sans text-xs leading-4 text-white">{meeting.area} · {meeting.distance}</Text>
      </View>
      {meetingImages[meeting.id] ? <Image source={meetingImages[meeting.id]} className="!h-[117px] !w-[36%] max-w-[140px] rounded-card" resizeMode="cover" /> : null}
    </Pressable>
  );
}

export function ExploreScreen({ navigation }: TabProps<'Explore'>) {
  const root = navigation.getParent<RootNav>();
  const { profile, district, position, setPosition, locationAllowed, setLocationAllowed, filters, setFilters } = useSession();
  const username = profile?.username;
  useFocusEffect(useCallback(() => {
    if (Platform.OS === 'web' || locationAllowed === false || position) return;
    let active = true;
    void (async () => {
      const { granted } = await getForegroundPermissionsAsync();
      if (!granted || !active) return;
      const { coords } = await getCurrentPositionAsync();
      if (!active) return;
      setLocationAllowed(true);
      setPosition({ latitude: coords.latitude, longitude: coords.longitude });
    })().catch(() => undefined);
    return () => { active = false; };
  }, [locationAllowed, position, setLocationAllowed, setPosition, username]));
  const query = useNearbyQuery();
  const loadMeetings = useCallback(() => adventureApi.getMeetings({
    ...query,
    categories: filters.categories,
    filterInterests: filters.interests,
    interests: filters.sort === 'nearby' ? profile?.interests.map(({ slug }) => slug) : undefined,
    sort: filters.sort,
  }), [query, filters.categories, filters.interests, filters.sort, profile?.interests]);
  const loadPings = useCallback(() => profile ? adventureApi.getNearbyPings(query) : Promise.resolve([]), [profile, query]);
  const { data, loading, error, retry } = useResource(loadMeetings);
  const pings = useResource(loadPings);
  useFocusEffect(useCallback(() => { retry(); pings.retry(); }, [retry, pings.retry]));
  const [list, setList] = useState(false);
  const meetings = data ?? [];
  const [featured, ...others] = meetings;
  const recommended = (featured?.interestMatches ?? 0) > 0;
  const personalized = !!profile?.interests.length && filters.sort === 'nearby';
  const open = (id: MeetingId) => openMeeting(root, id);
  return (
    <Screen scroll>
      <View className="px-5">
        <View className="mt-2 min-h-12 flex-row items-center justify-between gap-2">
          <View accessibilityRole="image" accessibilityLabel="Авантюра"><Logo /></View>
          <IconButton label="Поиск встреч" onPress={() => root?.navigate('Search')}><SearchIcon /></IconButton>
        </View>
        <View className="flex-row items-center justify-between gap-2">
          <Text className="min-w-0 flex-1 font-sans text-[13px] leading-[18px] text-muted">{position ? 'Рядом со мной' : 'Москва, ' + district}</Text>
          <ActionLink label="Изменить район" onPress={() => root?.navigate('District')} />
        </View>
        <Heading className="mt-1.5 text-[30px] leading-[36px]">Что рядом сегодня</Heading>
        <View className="mt-2.5 flex-row flex-wrap items-center gap-x-2">
          <Choice label="Карта" icon={<MapIcon />} active={!list} onPress={() => setList(false)} />
          <Choice label="Список" icon={<ListIcon />} active={list} onPress={() => setList(true)} />
          <View className="ml-auto"><Choice label="Фильтры" icon={<FiltersIcon />} active={filters.categories.length > 0 || filters.interests.length > 0}
            onPress={() => root?.navigate('Filters')} /></View>
        </View>
        {!list ? (
          <View className="mt-2.5">
            <NearbyMap center={query} userPosition={position} meetings={meetings} onMeeting={open}
              onLocation={() => root?.navigate('LocationSettings')} />
            <Text className="mt-2 font-sans text-xs leading-4 text-muted">Показаны приблизительные районы встреч</Text>
          </View>
        ) : null}
        {loading && !data ? <View className="mt-3"><Skeleton label="Загружаем встречи" /></View> : null}
        {error ? <View className="my-5"><StatusPanel title="Не удалось загрузить встречи" description="Проверьте интернет и повторите попытку." icon={<AreaIcon />}>
          <Action label="Повторить" onPress={retry} />
        </StatusPanel></View> : null}
        {pings.data?.length ? <View className="mt-4 gap-2">
          <SectionTitle>Пинги поблизости</SectionTitle>
          {pings.data.map((ping) => <Row key={ping.id} title={ping.title} detail={ping.message} icon={<PingIcon />}
            onPress={() => open(ping.meetingId)} />)}
        </View> : null}
        {pings.error ? <View className="mt-4"><StatusPanel title="Не удалось загрузить пинги" description="Проверьте соединение и повторите попытку.">
          <Action label="Повторить загрузку пингов" onPress={pings.retry} />
        </StatusPanel></View> : null}
        {data && !featured ? <View className="my-8"><StatusPanel title={'В пределах ' + filters.radius + ' км нет встреч'}
          description="Расширьте радиус или уберите часть фильтров." icon={<AreaIcon />}>
          {filters.radius !== 10 ? <Action label="Искать в радиусе 10 км" onPress={() => setFilters({ ...filters, radius: 10 })} /> : null}
          <Action label="Изменить фильтры" tone="secondary" onPress={() => root?.navigate('Filters')} />
        </StatusPanel></View> : null}
        {featured ? <>
          {list ? <Paragraph className="mb-4 mt-4 text-[13px]">
            {filters.sort === 'time' ? 'По времени начала' : personalized ? 'По интересам и расстоянию' : 'По расстоянию'}
          </Paragraph> : <View className="mb-3 mt-[19px]">
            <SectionTitle>{recommended ? 'Рекомендуем вам' : filters.sort === 'time' ? 'Скоро начнётся' : 'Ближайшая встреча'}</SectionTitle>
          </View>}
          <FeaturedMeeting meeting={featured} onPress={() => open(featured.id)} />
          {list ? <View className="mt-3 gap-3">
            {others.map((meeting) => <MeetingResult key={meeting.id} meeting={meeting} onPress={() => open(meeting.id)} />)}
            <Row title="Мои активные встречи" detail="Адреса и чаты встреч, куда вы идёте" icon={<ClockIcon />} onPress={() => navigation.navigate('Chats')} />
          </View> : null}
        </> : null}
      </View>
    </Screen>
  );
}

function ChatCard({ chat, onPress }: { chat: EventChat; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={chat.title + (chat.unread ? ', непрочитанных: ' + chat.unread : '') + '. ' + chat.latestMessage}
      onPress={onPress} className="min-h-[78px] flex-row items-center gap-3 rounded-card bg-white p-3 web:focus-visible:ring-2 web:focus-visible:ring-green">
      {chatImages[chat.id] ? <Image source={chatImages[chat.id]} className="!h-[52px] !w-11 rounded-[12px]" resizeMode="cover" /> : <ChatIcon />}
      <View className="min-w-0 flex-1 gap-1">
        <View className="flex-row items-center gap-2">
          <Text numberOfLines={1} className="min-w-0 flex-1 font-bold text-[15px] leading-5 text-ink">{chat.title}</Text>
          <Text className="font-sans text-xs leading-4 text-muted">{chat.latestTime}</Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Text numberOfLines={1} className="min-w-0 flex-1 font-sans text-[13px] leading-[18px] text-muted">{chat.latestMessage}</Text>
          {chat.unread > 0 ? <View className="h-[22px] min-w-6 items-center justify-center rounded-full bg-lime px-1.5">
            <Text className="font-bold text-[11px] text-ink">{chat.unread}</Text>
          </View> : null}
        </View>
      </View>
    </Pressable>
  );
}

export function ChatsScreen({ navigation }: TabProps<'Chats'>) {
  const root = navigation.getParent<RootNav>();
  const { profile } = useSession();
  const loadChats = useCallback(() => profile ? adventureApi.getChats() : Promise.resolve([]), [profile]);
  const { data, loading, error, retry } = useResource(loadChats);
  useFocusEffect(useCallback(() => { retry(); }, [retry]));
  return <Screen scroll>
    <View className="px-5 pt-[17px]">
      <Heading>Чаты</Heading>
      <Paragraph className="mt-3">Чаты встреч, в которых вы участвуете.</Paragraph>
      <View className="mt-10 gap-5">
        {!profile ? <GuestGate navigation={root} title="Чаты участников" /> : <>
          {loading && !data ? <Skeleton label="Загружаем чаты" /> : null}
          {error ? <StatusPanel title="Не удалось загрузить чаты" description="Проверьте интернет и повторите попытку." icon={<ChatIcon />}>
            <Action label="Повторить" onPress={retry} />
          </StatusPanel> : null}
          {data?.length === 0 ? <StatusPanel title="Пока нет чатов" description="Чат появится после вступления во встречу." icon={<ChatIcon />}>
            <Action label="Посмотреть встречи" onPress={() => navigation.navigate('Explore')} />
          </StatusPanel> : null}
          {[false, true].map((archived) => {
            const chats = data?.filter((chat) => chat.archived === archived);
            if (!chats?.length) return null;
            return <View key={String(archived)} className={archived ? 'mt-6 gap-3' : 'gap-3'}>
              <SectionTitle>{archived ? 'Прошедшие' : 'Активные'}</SectionTitle>
              {chats.map((chat) => <ChatCard key={chat.id} chat={chat} onPress={() => root?.navigate('MeetingChat', { id: chat.id })} />)}
            </View>;
          })}
        </>}
      </View>
    </View>
  </Screen>;
}

const notificationIcons = { ping: PingIcon, reminder: ClockIcon, chat: ChatIcon, meeting: AreaIcon, ended: ClockIcon };

export function NotificationsScreen({ navigation }: TabProps<'Notifications'>) {
  const root = navigation.getParent<RootNav>();
  const { profile } = useSession();
  const loadNotifications = useCallback(async () => {
    if (!profile) return { items: [], unread: 0 };
    const [items, unread] = await Promise.all([adventureApi.getNotifications(), adventureApi.getUnreadCount()]);
    return { items, unread };
  }, [profile]);
  const { data, loading, error, retry } = useResource(loadNotifications);
  useFocusEffect(useCallback(() => { if (profile) retry(); }, [profile, retry]));
  useFocusEffect(useCallback(() => {
    if (!profile) return;
    let unsubscribe: (() => void) | undefined;
    const sync = (state: string) => {
      if (state === 'active') unsubscribe ??= adventureApi.subscribeToNotifications(retry);
      else {
        unsubscribe?.();
        unsubscribe = undefined;
      }
    };
    const listener = AppState.addEventListener('change', sync);
    sync(AppState.currentState ?? 'active');
    return () => {
      listener.remove();
      unsubscribe?.();
    };
  }, [profile, retry]));
  const [markError, setMarkError] = useState('');
  async function open(item: NotificationItem) {
    setMarkError('');
    try {
      if (!item.read) await adventureApi.markNotificationRead(item.id);
      retry();
    } catch {
      setMarkError('Не удалось отметить уведомление прочитанным. Попробуйте ещё раз.');
      return;
    }
    if (item.kind === 'chat') root?.navigate('MeetingChat', { id: item.meetingId });
    else openMeeting(root, item.meetingId);
  }
  return <Screen scroll>
    <View className="px-5 pt-[17px]">
      <Heading>Уведомления</Heading>
      {profile && data?.unread ? <Paragraph className="mt-3">{'Непрочитанных: ' + data.unread}</Paragraph> : null}
      <View className={data?.items.length === 0 ? 'mt-[136px] gap-4' : 'mt-10 gap-6'}>
        {!profile ? <GuestGate navigation={root} title="Ваши уведомления" /> : <>
          {markError ? <Feedback>{markError}</Feedback> : null}
          {loading && !data ? <Skeleton label="Загружаем уведомления" /> : null}
          {error ? <StatusPanel title="Не удалось загрузить уведомления" description="Проверьте интернет и повторите попытку." icon={<BellIcon />}>
            <Action label="Повторить" onPress={retry} />
          </StatusPanel> : null}
          {data?.items.length === 0 ? <StatusPanel title="Пока ничего нового" description="Здесь появятся пинги, напоминания и сообщения." icon={<BellIcon />} /> : null}
          {(['today', 'earlier'] as const).map((period) => {
            const group = data?.items.filter((item) => item.period === period);
            if (!group?.length) return null;
            return <View key={period} className="gap-2.5">
              <SectionTitle>{period === 'today' ? 'Сегодня' : 'Ранее'}</SectionTitle>
              {group.map((item) => {
                const Icon = notificationIcons[item.kind];
                return <Row key={item.id} title={item.title} detail={item.description} icon={<Icon />}
                  unread={!item.read} highlight={item.kind === 'ping' && !item.read} onPress={() => void open(item)} />;
              })}
            </View>;
          })}
        </>}
      </View>
    </View>
  </Screen>;
}

export function ProfileScreen({ navigation }: TabProps<'Profile'>) {
  const root = navigation.getParent<RootNav>();
  const { profile, district, setAvatarDraft } = useSession();

  return <Screen scroll>
    <View className="px-5 pt-[17px]">
      <Heading>Профиль</Heading>
      <View className="mt-[30px]">
        {!profile ? <GuestGate navigation={root} title="Ваш профиль" /> : <>
          <View className="min-h-[120px] flex-row items-start gap-4 rounded-[20px] bg-green px-3.5 py-[18px]">
            <Avatar value={profile.avatar} />
            <View className="min-w-0 flex-1 gap-1 pt-1">
              <Text className="font-bold text-[25px] leading-[30px] text-white">{profile.name || profile.username}</Text>
              <Text className="font-sans text-sm leading-[19px] text-white">@{profile.username}</Text>
            </View>
          </View>
          <View className="mt-[19px] gap-2.5">
            <Row title="Редактировать профиль" detail="Имя, фото и о себе" icon={<EditIcon />}
              onPress={() => { setAvatarDraft(undefined); root?.navigate('EditProfile'); }} />
            <Row title="Мои интересы" detail={profile.interests.map(({ name }) => name).join(', ') || 'Добавьте интересы'} icon={<HeartIcon />}
              onPress={() => root?.navigate('EditInterests')} />
            <Row title="Геолокация" detail={district} icon={<LocateIcon />} onPress={() => root?.navigate('LocationSettings')} />
            <Row title="Уведомления" detail="Пинги, встречи, сообщения" icon={<SettingsBell />} onPress={() => root?.navigate('NotificationSettings')} />
          </View>
          <View className="mt-9"><Row title="Выйти из аккаунта" icon={<LogoutIcon />} onPress={() => root?.navigate('Logout')} /></View>
        </>}
      </View>
    </View>
  </Screen>;
}
