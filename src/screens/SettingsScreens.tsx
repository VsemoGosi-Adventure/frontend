import { useCallback, useState } from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getCurrentPositionAsync, requestForegroundPermissionsAsync } from 'expo-location';
import { adventureApi } from '../api';
import { eventCategories } from '../api/eventCategories';
import { defaultInterestCatalog } from '../api/interestCatalog';
import type { District, Radius } from '../api/types';
import { Action, ActionLink, Avatar, Choice, Feedback, Field, FormIntro, FormPage, Hint, Paragraph, Row, Skeleton, StatusPanel } from '../components/MobileUI';
import { AreaIllustration } from '../components/MapArt';
import { usePendingAction } from '../hooks/usePendingAction';
import { useResource } from '../hooks/useResource';
import { defaultFilters, useSession } from '../navigation/AppSession';
import { useNearbyQuery } from '../navigation/useNearbyQuery';
import type { RootStackParamList } from '../navigation/types';
import { InterestChoices, useInterestCatalog } from './AuthScreens';
import { MeetingResult } from './MainScreens';
import Pin from '../../assets/figma/mobile/pin.svg';
import Locate from '../../assets/figma/mobile/locate.svg';
import Info from '../../assets/figma/mobile/info.svg';
import Bell from '../../assets/figma/mobile/profile-bell.svg';
import Ping from '../../assets/figma/mobile/ping.svg';
import Clock from '../../assets/figma/mobile/clock.svg';
import Chat from '../../assets/figma/mobile/row-chat.svg';
import Check from '../../assets/figma/mobile/check.svg';

type Props<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;

export function LocationPermissionScreen({ navigation }: Props<'LocationPermission'>) {
  const { profile, setLocationAllowed, setPosition } = useSession();
  const { busy, error, setError, run } = usePendingAction('Не удалось получить разрешение. Можно выбрать район вручную.');
  function request() {
    void run(async () => {
      const result = await requestForegroundPermissionsAsync();
      setLocationAllowed(result.granted);
      if (result.granted) {
        const { coords } = await getCurrentPositionAsync();
        const position = { latitude: coords.latitude, longitude: coords.longitude };
        if (profile) await adventureApi.setProfileLocation(position);
        setPosition(position);
        navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
      }
      else setError('Доступ к геолокации выключен. Выберите район вручную.');
    });
  }
  return <FormPage onBack={() => navigation.goBack()} footer={<>
    {error ? <Feedback>{error}</Feedback> : null}
    <Action label="Разрешить геолокацию" busy={busy} onPress={request} />
    <Action label="Выбрать район вручную" tone="secondary" onPress={() => navigation.navigate('District', { onboarding: true })} />
  </>}>
    <FormIntro context="Геолокация" title="Встречи рядом" description="Разреши доступ, чтобы искать встречи поблизости. Для пингов сервер использует приблизительные координаты в течение 24 часов. Можно выбрать район вручную." />
    <View className="mt-8"><AreaIllustration variant="location" /></View>
  </FormPage>;
}

export function DistrictScreen({ navigation, route }: Props<'District'>) {
  const { profile, district, setDistrict, setPosition, setLocationAllowed } = useSession();
  const [selected, setSelected] = useState<District>(district);
  const { busy, error, run } = usePendingAction('Не удалось сохранить район. Попробуйте ещё раз.');
  const confirm = () => void run(async () => {
    if (profile) await adventureApi.setProfileLocation(null);
    setDistrict(selected);
    setLocationAllowed(false);
    setPosition(null);
    if (route.params?.onboarding || !navigation.canGoBack()) navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
    else navigation.goBack();
  });
  return <FormPage onBack={() => navigation.canGoBack() ? navigation.goBack() : navigation.replace('Main')}
    footer={<>
      {error ? <Feedback>{error}</Feedback> : null}
      <Action label="Показать встречи" onPress={confirm} busy={busy} />
    </>}>
    <FormIntro title="Выберите район" description="Будем показывать встречи в этом районе." />
    <View className="mt-8"><AreaIllustration variant="district" /></View>
    <View className="mt-4 gap-2">
      {(['Чистые пруды', 'Покровка'] as const).map((name) =>
        <Row key={name} title={name} detail={selected === name ? 'Текущий район поиска' : undefined}
          icon={selected === name ? <Check /> : <Pin />} highlight={selected === name} onPress={() => setSelected(name)} />)}
      <Hint title="Пинги поблизости" detail="Для получения пингов нужна геолокация телефона." icon={<Locate />} />
    </View>
  </FormPage>;
}

export function SearchScreen({ navigation }: Props<'Search'>) {
  const nearby = useNearbyQuery();
  const load = useCallback(() => adventureApi.getMeetings(nearby), [nearby]);
  const { data, loading, error, retry } = useResource(load);
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const matches = data?.filter((meeting) => (meeting.title + ' ' + meeting.category).toLowerCase().includes(term));
  return <FormPage onBack={() => navigation.canGoBack() ? navigation.goBack() : navigation.replace('Main')}>
    <FormIntro title="Найти встречу" />
    <Field label="Название или интерес" placeholder="Например, кофе" value={query} onChangeText={setQuery} inputMode="search" className="mt-9" />
    <View className="mt-6 gap-3">
      {loading && !data ? <Skeleton label="Ищем встречи" /> : null}
      {error ? <StatusPanel title="Не удалось загрузить встречи" description="Проверьте интернет и повторите попытку."><Action label="Повторить" onPress={retry} /></StatusPanel> : null}
      {matches?.length ? <>
        <Paragraph className="text-[13px]">Найдено {matches.length}</Paragraph>
        {matches.map((meeting) => <MeetingResult key={meeting.id} meeting={meeting} onPress={() => navigation.navigate('MeetingOpen', { id: meeting.id })} />)}
      </> : matches ? <Paragraph>Встречи не найдены. Попробуйте другое название или интерес.</Paragraph> : null}
      <ActionLink label="Открыть фильтры" onPress={() => navigation.navigate('Filters')} />
    </View>
  </FormPage>;
}

export function FiltersScreen({ navigation }: Props<'Filters'>) {
  const { filters, setFilters, profile } = useSession();
  const [draft, setDraft] = useState(filters);
  const loadCatalog = useCallback(async () => profile
    ? adventureApi.getInterestCatalog()
    : defaultInterestCatalog.map(([slug, name], index) => ({ id: index + 1, slug, name })), [profile]);
  const catalog = useResource(loadCatalog);
  return <FormPage onBack={() => navigation.canGoBack() ? navigation.goBack() : navigation.replace('Main')} footer={<>
    <Action label="Показать встречи" onPress={() => { setFilters(draft); navigation.popTo('Main', { screen: 'Explore' }); }} />
    <Action tone="secondary" label="Сбросить фильтры" onPress={() => setDraft(defaultFilters)} />
  </>}>
    <FormIntro title="Фильтры" />
    <View className="mt-8 gap-2">
      <Text accessibilityRole="header" className="font-bold text-[21px] text-ink">Категории мероприятий</Text>
      <View className="flex-row flex-wrap gap-2">
        {eventCategories.map((label) => {
          const active = draft.categories.includes(label);
          return <Choice key={label} label={label} active={active} onPress={() => setDraft((current) => ({ ...current,
            categories: active ? current.categories.filter((item) => item !== label) : [...current.categories, label],
          }))} />;
        })}
      </View>
      <Text accessibilityRole="header" className="mt-4 font-bold text-[21px] text-ink">Интересы</Text>
      {catalog.loading && !catalog.data ? <Skeleton label="Загружаем интересы" /> : null}
      {catalog.error ? <ActionLink label="Повторить загрузку интересов" onPress={catalog.retry} /> : null}
      <View className="flex-row flex-wrap gap-2">
        {catalog.data?.map(({ slug, name }) => {
          const active = draft.interests.includes(slug);
          return <Choice key={slug} label={name} active={active} onPress={() => setDraft((current) => ({ ...current,
            interests: active ? current.interests.filter((item) => item !== slug) : [...current.interests, slug],
          }))} />;
        })}
      </View>
      <Text accessibilityRole="header" className="mt-4 font-bold text-[21px] text-ink">Радиус поиска</Text>
      <View className="flex-row flex-wrap gap-2">
        {([1, 3, 10] as Radius[]).map((radius) => <Choice key={radius} label={radius + ' км'} active={draft.radius === radius}
          onPress={() => setDraft((current) => ({ ...current, radius }))} />)}
      </View>
      <Text accessibilityRole="header" className="mt-4 font-bold text-[21px] text-ink">Сортировка</Text>
      <Row title="По интересам и расстоянию" detail="Сначала встречи по вашим интересам" icon={<Check />}
        highlight={draft.sort === 'nearby'} onPress={() => setDraft((current) => ({ ...current, sort: 'nearby' }))} />
      <Row title="По времени начала" icon={<Clock />} highlight={draft.sort === 'time'}
        onPress={() => setDraft((current) => ({ ...current, sort: 'time' }))} />
    </View>
  </FormPage>;
}

export function EditProfileScreen({ navigation }: Props<'EditProfile'>) {
  const { profile, avatarDraft, setAvatarDraft, saveProfile } = useSession();
  const [name, setName] = useState(profile?.name ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const { busy, error, run } = usePendingAction();

  const save = () => void run(async () => {
    await saveProfile({ name: name.trim(), bio: bio.trim(), ...(avatarDraft === undefined ? {} : { avatar: avatarDraft }) });
    setAvatarDraft(undefined);
    navigation.goBack();
  });
  return <FormPage onBack={() => { setAvatarDraft(undefined); navigation.goBack(); }}
    footer={<Action label="Сохранить" onPress={save} busy={busy} disabled={!name.trim()} />}>
    <FormIntro title="Редактировать профиль" />
    <View className="mt-6 flex-row items-center gap-[18px]">
      <Avatar value={avatarDraft === undefined ? profile?.avatar : avatarDraft} />
      <ActionLink label="Изменить фото" onPress={() => navigation.navigate('AvatarPicker', { from: 'profile' })} />
    </View>
    <Field label="Имя" value={name} onChangeText={setName} editable={!busy} maxLength={60} className="mt-7" />
    <Field label="О себе" value={bio} onChangeText={setBio} editable={!busy} maxLength={160} multiline className="mt-4" />
    {error ? <Feedback>{error}</Feedback> : null}
  </FormPage>;
}

export function EditInterestsScreen({ navigation }: Props<'EditInterests'>) {
  const { profile, saveProfile } = useSession();
  const [selected, setSelected] = useState(() => profile?.interests.map(({ id }) => id) ?? []);
  const catalog = useInterestCatalog();
  const { busy, error, run } = usePendingAction();
  const save = () => void run(async () => { await saveProfile({ interestIds: selected }); navigation.goBack(); });

  return <FormPage onBack={() => navigation.goBack()}
    footer={<Action label="Сохранить интересы" busy={busy} disabled={catalog.loading || !!catalog.error || !catalog.data} onPress={save} />}>
    <FormIntro title="Мои интересы" description="Выбранные темы влияют на встречи и пинги поблизости." />
    <View className="mt-5"><InterestChoices catalog={catalog} selected={selected} onChange={setSelected} busy={busy} /></View>
    <View className="mt-8"><Hint title={'Выбрано: ' + selected.length} detail="Изменения вступят в силу после сохранения." icon={<Info />} /></View>
    {error ? <Feedback>{error}</Feedback> : null}
  </FormPage>;
}

export function LocationSettingsScreen({ navigation }: Props<'LocationSettings'>) {
  const { profile, locationAllowed, setLocationAllowed, setPosition } = useSession();
  const { busy, error, run } = usePendingAction('Не удалось получить разрешение. Выберите район вручную.');
  const close = () => navigation.canGoBack() ? navigation.goBack() : navigation.replace('Main');
  return <FormPage onBack={close} footer={<Action label="Готово" onPress={close} />}>
    <FormIntro title="Геолокация" description="Для встреч рядом используются координаты устройства. Сервер сопоставляет приблизительные координаты для пингов в течение 24 часов." />
    <View className="mt-7 gap-3">
      <Row title={busy ? 'Проверяем разрешение…' : 'Использовать геолокацию'} detail="Нужна для пингов поблизости" icon={<Locate />}
        onPress={() => void run(async () => {
          const result = await requestForegroundPermissionsAsync();
          setLocationAllowed(result.granted);
          if (result.granted) {
            const { coords } = await getCurrentPositionAsync();
            const position = { latitude: coords.latitude, longitude: coords.longitude };
            if (profile) await adventureApi.setProfileLocation(position);
            setPosition(position);
            close();
          } else setPosition(null);
        })} />
      {profile ? <ActionLink label="Отключить пинги по геолокации" onPress={() => void run(async () => {
        await adventureApi.setProfileLocation(null);
        setLocationAllowed(false);
        setPosition(null);
        close();
      })} /> : null}
      <Row title="Выбрать район вручную" detail="Подходит для просмотра встреч" icon={<Pin />} onPress={() => navigation.navigate('District')} />
      <Hint title={locationAllowed ? 'Доступ включён' : 'Доступ выключен'}
        detail={locationAllowed ? 'Приложение может использовать геолокацию, пока открыто.' : 'Пинги по расстоянию появятся, когда разрешите доступ к геолокации.'} icon={<Info />} />
      {error ? <Feedback>{error}</Feedback> : null}
    </View>
  </FormPage>;
}

export function NotificationSettingsScreen({ navigation }: Props<'NotificationSettings'>) {
  const { error, run } = usePendingAction('Не удалось открыть системные настройки.');
  return <FormPage onBack={() => navigation.goBack()} footer={<>
    {Platform.OS !== 'web' ? <Action label="Открыть настройки телефона" tone="secondary" onPress={() => void run(() => Linking.openSettings())} /> : null}
    <Action label="Открыть уведомления" onPress={() => navigation.popTo('Main', { screen: 'Notifications' })} />
  </>}>
    <FormIntro title="Уведомления" description="Управляйте оповещениями в настройках телефона." />
    <View className="mt-6 gap-2">
      <Hint title="Уведомления на телефоне" detail="Чтобы получать push, разрешите уведомления в системных настройках." icon={<Bell />} />
      <View className="mt-6 gap-2">
        <Row title="Пинги рядом" detail="Приглашения по вашим интересам" icon={<Ping />} />
        <Row title="Встречи и напоминания" detail="Новые события и время начала" icon={<Clock />} />
        <Row title="Сообщения" detail="Новые сообщения в чатах встреч" icon={<Chat />} />
      </View>
      {error ? <Feedback>{error}</Feedback> : null}
    </View>
  </FormPage>;
}

export function LogoutScreen({ navigation }: Props<'Logout'>) {
  const { profile, setProfile } = useSession();
  const { busy, error, run } = usePendingAction('Не удалось выйти. Попробуйте ещё раз.');
  return <FormPage onBack={() => navigation.goBack()} footer={<View className="gap-2">
    <Text accessibilityRole="header" className="font-bold text-[26px] text-ink">Выйти из аккаунта?</Text>
    <Paragraph className="mb-4">Можно будет смотреть встречи как гость.</Paragraph>
    {error ? <Feedback>{error}</Feedback> : null}
    <Action label="Выйти" tone="danger" busy={busy} onPress={() => void run(async () => {
      await adventureApi.logout();
      setProfile(null);
      navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
    })} />
    <Action label="Отмена" tone="secondary" onPress={() => navigation.goBack()} />
  </View>}>
    <FormIntro title="Профиль" />
    <View className="mt-8"><Hint title={'Вы вошли как ' + (profile?.name || profile?.username || '')}
      detail={profile?.email ?? ''} icon={<Info />} /></View>
  </FormPage>;
}
