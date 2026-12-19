import { useCallback, useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { CommonActions } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { adventureApi } from '../api';
import { ApiError } from '../api/personal';
import type { Meeting, MeetingId } from '../api/types';
import { Action, ActionLink, BackButton, Choice, Feedback, Field, FormIntro, FormPage, Heading, Hint, Paragraph, Row, Skeleton, StatusPanel } from '../components/MobileUI';
import { AreaIllustration } from '../components/MapArt';
import { useResource } from '../hooks/useResource';
import { usePendingAction } from '../hooks/usePendingAction';
import { useSession } from '../navigation/AppSession';
import type { RootStackParamList } from '../navigation/types';
import { meetingImages } from './MainScreens';
import Pin from '../../assets/figma/mobile/pin.svg';
import Clock from '../../assets/figma/mobile/clock.svg';
import Person from '../../assets/figma/mobile/avatar-picker.svg';
import Ping from '../../assets/figma/mobile/ping.svg';
import Lock from '../../assets/figma/meeting-open/lock-keyhole.svg';

type Props<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;

const eventDetails: Record<string, { end: string; description: string; address: string } | undefined> = {
  coffee: { end: '19:30', description: 'Выпьем кофе и познакомимся. Можно прийти впервые и ненадолго.', address: 'Мясницкая улица, 24' },
  games: { end: '21:00', description: 'Собираемся за настолками. Правила объясним на месте.', address: 'Район Покровки' },
  jazz: { end: '21:00', description: 'Послушаем живой джаз в городском дворе.', address: 'Басманный район' },
};

function EventHeader({ back }: { back: () => void }) {
  return <View className="mb-2 mt-3 flex-row items-center gap-3">
    <BackButton onPress={back} />
    <Text accessibilityRole="header" className="font-bold text-[19px] text-ink">Встреча</Text>
  </View>;
}

function EventLine({ icon, children }: { icon: React.ReactNode; children: string }) {
  return <View className="flex-row items-center gap-2">
    {icon}<Text className="min-w-0 flex-1 font-sans text-sm leading-5 text-ink">{children}</Text>
  </View>;
}

function EventResource({ id, children }: { id: MeetingId; children: (meeting: Meeting) => React.ReactNode }) {
  const { profile } = useSession();
  const load = useCallback(() => adventureApi.getMeeting(id), [id, profile]);
  const { data: event, loading, error, retry } = useResource(load);
  if (error) return <StatusPanel title="Не удалось загрузить встречу" description="Проверьте интернет и повторите попытку.">
    <Action label="Повторить" onPress={retry} />
  </StatusPanel>;
  if (loading) return <Skeleton label="Загружаем встречу" />;
  if (!event) return <StatusPanel title="Встреча недоступна" description="Вернитесь к списку встреч." />;
  return children(event);
}

function schedule(meeting: Meeting) {
  const end = meeting.endsAt ? new Date(meeting.endsAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : eventDetails[meeting.id]?.end;
  return (meeting.date ?? 'Сегодня') + ', ' + meeting.time + (end ? '–' + end : '');
}

export function MeetingOpenScreen({ route, navigation }: Props<'MeetingOpen'>) {
  const id = route.params?.id ?? 'coffee';
  const { profile } = useSession();
  const { busy, error, run } = usePendingAction('Не удалось вступить во встречу. Попробуйте ещё раз.');
  const back = () => navigation.canGoBack() ? navigation.goBack() : navigation.replace('Main');
  return <FormPage>
    <EventHeader back={back} />
    <EventResource id={id}>{(meeting) => <>
      {meetingImages[id] ? <Image source={meetingImages[id]} className="!h-[180px] !w-full rounded-[20px]" resizeMode="cover" /> : null}
      <Text className="mt-4 font-medium text-[13px] leading-[18px] text-green">{meeting.category}</Text>
      <Heading className="mt-1">{meeting.title}</Heading>
      <View className="mt-3 gap-1">
        <EventLine icon={<Clock />}>{schedule(meeting)}</EventLine>
        <EventLine icon={<Pin />}>{meeting.area + ' · примерный район'}</EventLine>
        <EventLine icon={<Person />}>{meeting.capacity === null ? 'Участников: ' + meeting.participants
          : Math.max(0, meeting.capacity - meeting.participants) + ' из ' + meeting.capacity + ' мест свободны'}</EventLine>
      </View>
      <Paragraph className="mt-4 text-[15px] leading-5">{meeting.description ?? eventDetails[id]?.description}</Paragraph>
      <View className="mt-9"><Hint title="Адрес и чат после вступления"
        detail="В ленте отображается примерный район." icon={<Lock />} /></View>
      <View className="mt-6 gap-2">
        {error ? <Feedback>{error}</Feedback> : null}
        <Action label={profile ? (meeting.access === 'joined' ? 'Открыть встречу' : 'Присоединиться') : 'Войти и присоединиться'}
          busy={busy} disabled={meeting.archived} onPress={() => {
            if (!profile) { navigation.navigate('Login'); return; }
            void run(async () => {
              if (meeting.access !== 'joined') await adventureApi.joinMeeting(id);
              navigation.replace('MeetingConfirmed', { id });
            });
          }} />
      </View>
    </>}</EventResource>
  </FormPage>;
}

export function MeetingConfirmedScreen({ route, navigation }: Props<'MeetingConfirmed'>) {
  const id = route.params?.id ?? 'coffee';
  const back = () => navigation.canGoBack() ? navigation.goBack() : navigation.replace('Main');
  return <FormPage footer={<>
    <Action label="Пинг рядом" tone="secondary" onPress={() => navigation.navigate('PingCreate', { id })} />
    <Action label="Открыть чат" onPress={() => navigation.navigate('MeetingChat', { id })} />
    <ActionLink label="Покинуть встречу" onPress={() => navigation.navigate('LeaveMeeting', { id })} />
  </>}>
    <EventHeader back={back} />
    <EventResource id={id}>{(meeting) => <>
      <Text className="mb-3 mt-2 self-start rounded-input bg-lime px-4 py-2 font-medium text-[13px] text-ink">Вы идёте</Text>
      <Heading>{meeting.title}</Heading>
      <Paragraph className="mb-4 mt-8 text-sm">{schedule(meeting)}</Paragraph>
      <AreaIllustration variant="district" />
      <View className="mt-3 gap-2">
        <Row title={meeting.address || eventDetails[id]?.address || meeting.area} icon={<Pin />} />
        <Row title="Участники" detail={meeting.capacity === null ? String(meeting.participants) : meeting.participants + ' из ' + meeting.capacity} icon={<Person />} />
      </View>
    </>}</EventResource>
  </FormPage>;
}

export function MeetingProtectedScreen({ navigation }: Props<'MeetingProtected'>) {
  return <FormPage onBack={() => navigation.goBack()} footer={<Action label="К встречам" onPress={() => navigation.popTo('Main')} />}>
    <FormIntro title="Заявка на рассмотрении" description="Организатор сообщит о решении в уведомлениях." />
  </FormPage>;
}

export function LeaveMeetingScreen({ route, navigation }: Props<'LeaveMeeting'>) {
  const { busy, error, run } = usePendingAction();
  const id = route.params.id;
  return <FormPage onBack={() => navigation.goBack()} footer={<>
    {error ? <Feedback>{error}</Feedback> : null}
    <Action label="Покинуть встречу" tone="danger" busy={busy} onPress={() => void run(async () => {
      await adventureApi.leaveMeeting(id);
      navigation.reset({ index: 1, routes: [{ name: 'Main' }, { name: 'MeetingOpen', params: { id } }] });
    })} />
    <Action label="Остаться" tone="secondary" onPress={() => navigation.goBack()} />
  </>}>
    <FormIntro title="Покинуть встречу?" description="Ваше место освободится для других участников." />
  </FormPage>;
}

export function PingCreateScreen({ route, navigation }: Props<'PingCreate'>) {
  const id = route.params?.id ?? 'coffee';
  const [radius, setRadius] = useState<500 | 1000>(500);
  const [message, setMessage] = useState('');
  return <FormPage onBack={() => navigation.goBack()}
    footer={<Action label="Проверить и отправить" disabled={!message.trim()} onPress={() => navigation.navigate('PingReview', { id, radius, message: message.trim() })} />}>
    <FormIntro title="Пинг рядом" description="Позовите людей, которые находятся рядом и интересуются вашей встречей." />
    <View className="mt-4 gap-5">
      <EventResource id={id}>{(meeting) => <Row title={meeting.title} detail={schedule(meeting)} icon={<Ping />} />}</EventResource>
      <Field label="Короткое сообщение" placeholder="Есть два места, присоединяйтесь" value={message} onChangeText={setMessage} multiline maxLength={120} />
      <Text accessibilityRole="header" className="font-bold text-[21px] text-ink">Радиус пинга</Text>
      <View className="flex-row gap-2">
        <Choice label="500 м" active={radius === 500} onPress={() => setRadius(500)} />
        <Choice label="1 км" active={radius === 1000} onPress={() => setRadius(1000)} />
      </View>
      <Hint title="Адрес остаётся закрытым" detail="Точное место увидят только те, кто вступит во встречу." icon={<Lock />} />
    </View>
  </FormPage>;
}

export function PingReviewScreen({ route, navigation }: Props<'PingReview'>) {
  const { id, radius, message } = route.params;
  const { busy, error, setError, run } = usePendingAction('Не удалось отправить пинг. Попробуйте ещё раз.');
  return <FormPage onBack={() => navigation.goBack()} footer={<>
    {error ? <Feedback>{error}</Feedback> : null}
    <Action label="Отправить пинг" busy={busy} onPress={() => void run(async () => {
      try {
        const endsAt = await adventureApi.createPing(id, radius, message);
        if (!navigation.isFocused()) return;
        navigation.dispatch((state) => {
          const previous = state.routes.slice(0, state.index);
          const routes = previous[previous.length - 1]?.name === 'PingCreate' ? previous.slice(0, -1) : previous;
          const meeting = routes[routes.length - 1]?.name === 'MeetingConfirmed' ? [] : [{ name: 'MeetingConfirmed', params: { id } }];
          return CommonActions.reset({
            ...state,
            index: routes.length + meeting.length,
            routes: [...routes, ...meeting, { name: 'PingSent', params: { id, radius, endsAt } }],
          });
        });
      } catch (error) {
        if (!(error instanceof ApiError) || error.reason !== 'event has reached maximum participants') throw error;
        setError('На встрече нет свободных мест. Пинг можно отправить, когда место освободится.');
      }
    })} />
  </>}>
    <FormIntro title="Проверьте пинг" description="Пинг появится в списке встреч поблизости." />
    <View className="mt-6 gap-4">
      <EventResource id={id}>{(meeting) => <Row title={meeting.title} detail={schedule(meeting)} icon={<Ping />} />}</EventResource>
      <Hint title={radius === 500 ? 'Радиус 500 м' : 'Радиус 1 км'} detail={message} icon={<Clock />} />
    </View>
  </FormPage>;
}

export function PingSentScreen({ route, navigation }: Props<'PingSent'>) {
  const { id, radius, endsAt } = route.params;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const formatted = Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0');
  const back = () => navigation.canGoBack() ? navigation.goBack() : navigation.replace('MeetingConfirmed', { id });
  return <FormPage onBack={back}
    footer={<Action label="Вернуться к встрече" onPress={back} />}>
    <FormIntro title={remaining ? 'Пинг отправлен' : 'Пинг завершился'} />
    <View className="mt-8 gap-4">
      <AreaIllustration variant="location" />
      <View className="gap-1 rounded-[20px] bg-green p-4">
        <Text className="font-sans text-sm text-white">Осталось до окончания</Text>
        <Text className="font-bold text-[32px] leading-9 text-lime">{formatted}</Text>
      </View>
      <Hint title={radius === 500 ? 'Радиус 500 м' : 'Радиус 1 км'}
        detail="Пинг действует, пока есть свободные места и не истёк таймер." icon={<Clock />} />
    </View>
  </FormPage>;
}
