import { useCallback, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { adventureApi } from '../api';
import type { EventChat, Meeting, MeetingId, NotificationItem } from '../api/types';
import { Action, ActionLink, Avatar, Choice, Feedback, Heading, Hint, IconButton, Paragraph, Row, Skeleton, StatusPanel } from '../components/MobileUI';
import { NearbyMap } from '../components/MapArt';
import { Screen } from '../components/ui';
import { useResource } from '../hooks/useResource';
import { useSession } from '../navigation/AppSession';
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

export const meetingImages = {
  coffee: require('../../assets/figma/explore/meeting-image.jpg'),
  games: require('../../assets/figma/explore/meeting-image-2.jpg'),
  jazz: require('../../assets/figma/explore/meeting-image-3.jpg'),
};

const chatImages = {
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
      className="min-h-[72px] flex-row items-center gap-3 rounded-card border border-line bg-white p-2 focus-visible:border-green">
      <Image source={meetingImages[meeting.id]} className="!h-[52px] !w-11 rounded-[12px]" resizeMode="cover" />
      <View className="min-w-0 flex-1 gap-1">
        <Text numberOfLines={1} className="font-bold text-[15px] leading-5 text-ink">{meeting.title}</Text>
        <Text className="font-sans text-[13px] leading-[17px] text-muted">{meeting.time} · {meeting.area} · {meeting.capacity - meeting.participants} мест</Text>
      </View>
      <Chevron />
    </Pressable>
  );
}

function FeaturedMeeting({ meeting, onPress }: { meeting: Meeting; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={meeting.title + ', ' + meeting.time} onPress={onPress}
      className="min-h-[137px] flex-row items-stretch gap-2 rounded-[20px] bg-green p-2.5 focus-visible:border focus-visible:border-lime">
      <View className="min-w-0 flex-1 justify-between gap-1 py-1 pl-1">
        <Text className="font-medium text-xs leading-[17px] text-lime">{meeting.time}{meeting.id === 'coffee' ? '  /  через 18 мин' : ''}</Text>
        <Text className="font-bold text-2xl leading-[26px] text-white">{meeting.id === 'coffee' ? 'Кофе без\nпланов' : meeting.title}</Text>
        <Text className="font-sans text-xs leading-4 text-white">{meeting.capacity - meeting.participants} места · район в {meeting.distance}</Text>
      </View>
      <Image source={meetingImages[meeting.id]} className="!h-[117px] !w-[36%] max-w-[140px] rounded-card" resizeMode="cover" />
    </Pressable>
  );
}

export function ExploreScreen({ navigation }: TabProps<'Explore'>) {
  const root = navigation.getParent<RootNav>();
  const { profile, district, filters, setFilters, locationAllowed } = useSession();
  const { data, loading, error, retry } = useResource(adventureApi.getMeetings);
  const [list, setList] = useState(false);
  const meetings = (data ?? []).filter((item) =>
    item.distanceKm <= filters.radius && (!filters.categories.length || filters.categories.includes(item.category)))
    .sort((a, b) => filters.sort === 'time'
      ? a.time.localeCompare(b.time)
      : Number(b.area === district) - Number(a.area === district) || a.distanceKm - b.distanceKm);
  const [featured, ...others] = meetings;
  const open = (id: MeetingId) => openMeeting(root, id);
  return (
    <Screen scroll withBottomInset={false}>
      <View className="px-5">
        <View className="min-h-12 flex-row items-center justify-between gap-2">
          {list ? <Heading className="mt-4 text-[32px] leading-[37px]">Что рядом сегодня</Heading> :
            <View accessibilityRole="image" accessibilityLabel="Авантюра"><Logo /></View>}
          {!list ? <View className="mt-2"><IconButton label="Поиск встреч" onPress={() => root?.navigate('Search')}><SearchIcon /></IconButton></View> : null}
        </View>
        <View className="flex-row items-center justify-between gap-2">
          <Text className="min-w-0 flex-1 font-sans text-[13px] leading-[18px] text-muted">{list ? district + ' и соседние районы' : 'Москва, ' + district}</Text>
          <ActionLink label="Изменить район" onPress={() => root?.navigate('District')} />
        </View>
        {!list ? <Heading className="mt-[7px] text-[32px] leading-[37px]">Что рядом сегодня</Heading> : null}
        <View className="mt-2.5 flex-row flex-wrap items-center gap-x-2">
          <Choice label="Карта" icon={<MapIcon />} active={!list} onPress={() => setList(false)} />
          <Choice label="Список" icon={<ListIcon />} active={list} onPress={() => setList(true)} />
          <View className="ml-auto"><Choice label="Фильтры" icon={<FiltersIcon />} active={filters.categories.length > 0}
            onPress={() => root?.navigate('Filters')} /></View>
        </View>
        {loading && !data ? <View className="mt-2"><Skeleton label="Загружаем встречи" map={!list} /></View> : null}
        {error ? <View className="my-5"><StatusPanel title="Не удалось загрузить встречи" description="Проверьте интернет и повторите попытку." icon={<AreaIcon />}>
          <Action label="Повторить" onPress={retry} />
        </StatusPanel></View> : null}
        {data && !featured ? <View className="my-8"><StatusPanel title={'В пределах ' + filters.radius + ' км нет встреч'}
          description="Расширьте радиус или уберите часть фильтров." icon={<AreaIcon />}>
          {filters.radius !== 10 ? <Action label="Искать в радиусе 10 км" onPress={() => setFilters({ ...filters, radius: 10 })} /> : null}
          <Action label="Изменить фильтры" tone="secondary" onPress={() => root?.navigate('Filters')} />
        </StatusPanel></View> : null}
        {featured ? <>
          {list ? <Paragraph className="mb-4 mt-4 text-[13px]">{filters.sort === 'time' ? 'По времени начала' : 'По близости и интересам'}</Paragraph> :
            <View className="mt-[7px]">
              <NearbyMap meetings={meetings.map((item) => item.id)} onMeeting={open}
                onLocation={() => root?.navigate(locationAllowed ? 'District' : 'LocationSettings')} />
              <Text className="mt-2 font-sans text-xs leading-4 text-muted">Показаны приблизительные районы</Text>
              {profile ? <View className="mb-3 mt-[19px]"><SectionTitle>Ближайшая встреча</SectionTitle></View> :
                <View className="my-3"><Hint title="Режим гостя" detail="Встречи отсортированы по расстоянию и времени." icon={<InfoIcon />} /></View>}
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
      onPress={onPress} className="min-h-[78px] flex-row items-center gap-3 rounded-card border border-line bg-white py-2 pl-2 pr-3 focus-visible:border-green">
      <Image source={chatImages[chat.id]} className="!h-[52px] !w-11 rounded-[12px]" resizeMode="cover" />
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
  const { data, loading, error, retry } = useResource(adventureApi.getChats);
  useFocusEffect(useCallback(() => { retry(); }, [retry]));
  return <Screen scroll withBottomInset={false}>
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
  const { data, loading, error, retry } = useResource(adventureApi.getNotifications);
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
  return <Screen scroll withBottomInset={false}>
    <View className="px-5 pt-[17px]">
      <Heading>Уведомления</Heading>
      {data?.length !== 0 ? <Paragraph className="mt-3">Пинги, новые встречи и сообщения.</Paragraph> : null}
      <View className={data?.length === 0 ? 'mt-[136px] gap-4' : 'mt-10 gap-6'}>
        {!profile ? <GuestGate navigation={root} title="Ваши уведомления" /> : <>
          {markError ? <Feedback>{markError}</Feedback> : null}
          {loading && !data ? <Skeleton label="Загружаем уведомления" /> : null}
          {error ? <StatusPanel title="Не удалось загрузить уведомления" description="Проверьте интернет и повторите попытку." icon={<BellIcon />}>
            <Action label="Повторить" onPress={retry} />
          </StatusPanel> : null}
          {data?.length === 0 ? <StatusPanel title="Пока ничего нового" description="Здесь появятся пинги, напоминания и сообщения." icon={<BellIcon />} /> : null}
          {(['today', 'earlier'] as const).map((period) => {
            const group = data?.filter((item) => item.period === period);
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
  const username = profile?.username;
  const fetchProfile = useCallback(() => username ? adventureApi.getProfile(username) : Promise.resolve(null), [username]);
  const { data, loading, error, retry } = useResource(fetchProfile);

  return <Screen scroll withBottomInset={false}>
    <View className="px-5 pt-[17px]">
      <Heading>Профиль</Heading>
      <View className="mt-[30px]">
        {!profile ? <GuestGate navigation={root} title="Ваш профиль" /> : <>
          {loading && !data ? <Skeleton label="Загружаем профиль" /> : null}
          {error ? <StatusPanel title="Не удалось загрузить профиль" description="Проверьте интернет и повторите попытку.">
            <Action label="Повторить" onPress={retry} />
          </StatusPanel> : null}
          {data ? <>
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
              <Row title="Мои интересы" detail={profile.interests.join(', ') || 'Добавьте интересы'} icon={<HeartIcon />}
                onPress={() => root?.navigate('EditInterests')} />
              <Row title="Геолокация" detail={district} icon={<LocateIcon />} onPress={() => root?.navigate('LocationSettings')} />
              <Row title="Уведомления" detail="Пинги, встречи, сообщения" icon={<SettingsBell />} onPress={() => root?.navigate('NotificationSettings')} />
            </View>
            <View className="mt-9"><Row title="Выйти из аккаунта" icon={<LogoutIcon />} onPress={() => root?.navigate('Logout')} /></View>
          </> : null}
        </>}
      </View>
    </View>
  </Screen>;
}
