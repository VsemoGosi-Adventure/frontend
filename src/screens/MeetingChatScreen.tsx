import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { adventureApi } from '../api';
import type { ChatMessage, MeetingId } from '../api/types';
import { Action, BackButton, Feedback, Hint, IconButton, Skeleton, StatusPanel } from '../components/MobileUI';
import { Screen } from '../components/ui';
import { usePendingAction } from '../hooks/usePendingAction';
import { useResource } from '../hooks/useResource';
import type { RootStackParamList } from '../navigation/types';
import Send from '../../assets/figma/mobile/ic_send.svg';
import Info from '../../assets/figma/mobile/info.svg';
import ChatIcon from '../../assets/figma/mobile/row-chat.svg';

const avatars = {
  first: require('../../assets/figma/meeting-chat/avatar.jpg'),
  second: require('../../assets/figma/meeting-chat/avatar-2.jpg'),
};

function Bubble({ message, index }: { message: ChatMessage; index: number }) {
  return <View className={'flex-row items-start gap-2.5 ' + (message.mine ? 'justify-end' : '')}>
    {!message.mine ? <Image source={index === 0 ? avatars.first : avatars.second} className="!h-8 !w-8 rounded-full" /> : null}
    <View className={'w-[83%] max-w-[320px] rounded-card px-3 py-2 ' + (message.mine ? 'bg-soft' : 'bg-white')}>
      <Text className="font-medium text-xs leading-[17px] text-green">{message.author}</Text>
      <Text className="mt-1 font-sans text-[15px] leading-5 text-ink">{message.text}</Text>
      <Text className="mt-1 text-right font-sans text-[11px] leading-[15px] text-muted">{message.time}</Text>
    </View>
  </View>;
}

type Props = NativeStackScreenProps<RootStackParamList, 'MeetingChat'>;

function Conversation({ navigation, id }: Pick<Props, 'navigation'> & { id: MeetingId }) {
  const fetchMessages = useCallback(() => adventureApi.getMessages(id), [id]);
  const fetchMeeting = useCallback(() => adventureApi.getMeeting(id), [id]);
  const { data, loading, error, retry } = useResource(fetchMessages);
  const { data: meeting, retry: refreshMeeting } = useResource(fetchMeeting);
  const [sent, setSent] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);
  const { busy, error: sendError, run } = usePendingAction('Не удалось отправить сообщение. Попробуйте ещё раз.');
  const [now, setNow] = useState(Date.now);
  const endsAt = meeting?.endsAt;
  const archived = !!meeting?.archived || (endsAt !== undefined && endsAt <= now);
  const title = meeting?.title ?? 'Чат встречи';
  const receive = useCallback((message: ChatMessage) => {
    setSent((items) => items.some((item) => item.id === message.id) ? items : [...items, message]);
  }, []);
  useFocusEffect(useCallback(() => {
    setNow(Date.now());
    refreshMeeting();
  }, [refreshMeeting]));
  useFocusEffect(useCallback(() => {
    if (!archived) return adventureApi.subscribeToMessages(id, receive, retry);
  }, [archived, id, receive, retry]));

  useEffect(() => {
    if (archived || endsAt === undefined) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(2_147_483_647, Math.max(0, endsAt - Date.now())));
    return () => clearTimeout(timer);
  }, [archived, endsAt, now]);

  useEffect(() => {
    if (sent.length) scroll.current?.scrollToEnd({ animated: false });
  }, [sent]);

  function send() {
    const text = draft.trim();
    if (!text || archived) return;
    void run(async () => {
      const message = await adventureApi.sendMessage(id, text);
      receive(message);
      setDraft((current) => current.trim() === text ? '' : current);
    });
  }

  return <Screen>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
      <View className="min-h-[72px] flex-row items-center gap-2.5 bg-white px-5 pb-3 pt-2">
        <BackButton onPress={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Main', { screen: 'Chats' })} />
        <View className="min-w-0 flex-1 gap-1">
          <Text accessibilityRole="header" numberOfLines={1} className="font-bold text-[19px] leading-6 text-ink">{title}</Text>
          <Text className="font-sans text-[13px] leading-[18px] text-muted">{archived ? 'Встреча завершилась' : 'Чат участников'}</Text>
        </View>
        <IconButton label="Открыть встречу" onPress={() => navigation.navigate('MeetingOpen', { id })}><Info /></IconButton>
      </View>
      <ScrollView ref={scroll} className="flex-1" showsVerticalScrollIndicator={false} contentContainerClassName="gap-4 px-5 pb-5 pt-5" keyboardShouldPersistTaps="handled">
        <Text className="text-center font-sans text-xs text-muted">Сегодня</Text>
        {loading && !data ? <Skeleton label="Загружаем сообщения" /> : null}
        {error ? <StatusPanel title="Не удалось загрузить сообщения" description="Проверьте интернет и повторите попытку." icon={<ChatIcon />}>
          <Action label="Повторить" onPress={retry} />
        </StatusPanel> : null}
        {data ? <>
          {!archived ? <Text className="my-4 text-center font-sans text-xs text-muted">Вы присоединились к встрече</Text> : null}
          {data.length === 0 && !sent.length ? <StatusPanel title="Сообщений пока нет" description="Начните разговор, когда будете готовы." /> : null}
          {[...data, ...sent.filter((message) => !data.some((item) => item.id === message.id))]
            .map((message, index) => <Bubble key={message.id} message={message} index={index} />)}
        </> : null}
      </ScrollView>
      {archived ? <View className="px-5 pb-4"><Hint title="Чат доступен для чтения"
        detail="Встреча завершилась, отправка сообщений закрыта." icon={<Info />} /></View> :
        <View className="gap-2 px-5 pb-4 pt-2">
          {sendError ? <Feedback>{sendError}</Feedback> : null}
          <View className="flex-row items-center gap-2.5">
            <TextInput accessibilityLabel="Написать сообщение" value={draft} onChangeText={setDraft}
              placeholder="Написать сообщение" placeholderTextColor="#526052" maxLength={1000}
              onSubmitEditing={send} returnKeyType="send" className="h-[52px] min-w-0 flex-1 rounded-input bg-white px-3.5 font-sans text-[15px] text-ink web:focus:ring-2 web:focus:ring-green web:outline-none" />
            <IconButton label="Отправить сообщение" primary disabled={busy || !draft.trim()} onPress={send}><Send /></IconButton>
          </View>
        </View>}
    </KeyboardAvoidingView>
  </Screen>;
}

export function MeetingChatScreen({ route, navigation }: Props) {
  const id = route.params?.id ?? 'coffee';
  return <Conversation key={id} id={id} navigation={navigation} />;
}
