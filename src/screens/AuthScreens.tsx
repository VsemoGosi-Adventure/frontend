import { useState } from 'react';
import { View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { adventureApi } from '../api';
import { Action, ActionLink, Avatar, Choice, Feedback, Field, FormIntro, FormPage, Heading, Hint, Paragraph, Row, Skeleton, StatusPanel } from '../components/MobileUI';
import { AreaIllustration } from '../components/MapArt';
import { usePendingAction } from '../hooks/usePendingAction';
import { useResource } from '../hooks/useResource';
import { useSession } from '../navigation/AppSession';
import type { RootStackParamList } from '../navigation/types';
import Logo from '../../assets/figma/mobile/logo.svg';
import HeartIcon from '../../assets/figma/mobile/heart-note.svg';
import AvatarIcon from '../../assets/figma/mobile/avatar-picker.svg';
import RemoveIcon from '../../assets/figma/mobile/remove.svg';

type Props<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;

export function WelcomeScreen({ navigation }: Props<'Welcome'>) {
  return (
    <FormPage footer={<>
      <Action label="Посмотреть встречи" onPress={() => navigation.navigate('Main', { screen: 'Explore' })} />
      <Action label="Создать аккаунт" tone="secondary" onPress={() => navigation.navigate('Register')} />
      <ActionLink label="Войти" centered onPress={() => navigation.navigate('Login')} />
    </>}>
      <View accessibilityRole="image" accessibilityLabel="Авантюра" className="mb-5 mt-[13px]"><Logo /></View>
      <AreaIllustration variant="welcome" />
      <Heading className="mt-8">{'Компания\nуже рядом'}</Heading>
      <Paragraph className="mt-3">Посмотри, что происходит в городе, и присоединяйся к встрече.</Paragraph>
    </FormPage>
  );
}

type AccountProps = { register: boolean; onBack: () => void; onSwap: () => void; onSuccess: () => void };

function AccountForm({ register, onBack, onSwap, onSuccess }: AccountProps) {
  const { setProfile } = useSession();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ username?: string; email?: string; password?: string }>({});
  const { busy, error, setError, run } = usePendingAction('Не удалось отправить данные. Попробуйте ещё раз.');

  function submit() {
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase();
    const nextErrors = {
      username: register && !/^[a-z0-9_]{3,30}$/.test(cleanUsername) ? 'От 3 до 30 латинских букв, цифр или знаков подчёркивания' : undefined,
      email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ? 'Введите корректную почту' : undefined,
      password: password.length < (register ? 8 : 1) ? (register ? 'Пароль должен содержать не менее 8 символов' : 'Введите пароль') : undefined,
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    void run(async () => {
      const result = register
        ? await adventureApi.register({ username: cleanUsername, email: cleanEmail, password })
        : await adventureApi.login({ email: cleanEmail, password });
      if (result.ok) {
        setProfile(result.profile);
        onSuccess();
        return;
      }
      switch (result.reason) {
        case 'email-taken': setErrors({ email: 'Эта почта уже занята. Войдите или укажите другую.' }); break;
        case 'username-taken': setErrors({ username: 'Это имя пользователя уже занято' }); break;
        case 'invalid-credentials': setErrors({ password: 'Неверная почта или пароль' }); break;
        case 'invalid-input': setError('Сервер отклонил данные. Проверьте почту и пароль.'); break;
      }
    });
  }

  return (
    <FormPage onBack={onBack}>
      <FormIntro title={register ? 'Создать аккаунт' : 'Войти'} description={register
        ? 'Введите имя пользователя, почту и пароль.'
        : 'Войдите, чтобы присоединяться к встречам и общаться в чатах.'} />
      <View className={'gap-4 ' + (register ? 'mt-[39px]' : 'mt-6')}>
        {register ? <Field label="Имя пользователя" placeholder="masha" autoComplete="username" autoCapitalize="none"
          value={username} maxLength={30} onChangeText={(text) => { setUsername(text); setErrors((state) => ({ ...state, username: undefined })); }}
          error={errors.username} editable={!busy} /> : null}
        <Field label="Электронная почта" placeholder="masha@example.ru" inputMode="email" autoComplete="email" autoCapitalize="none"
          value={email} onChangeText={(text) => { setEmail(text); setErrors((state) => ({ ...state, email: undefined, password: undefined })); }}
          error={errors.email} editable={!busy} />
        <Field label="Пароль" placeholder="Введите пароль" password autoCapitalize="none" autoComplete={register ? 'new-password' : 'current-password'}
          value={password} onChangeText={(text) => { setPassword(text); setErrors((state) => ({ ...state, password: undefined })); }}
          onSubmitEditing={submit} returnKeyType="go" error={errors.password} editable={!busy} />
        {error ? <Feedback>{error}</Feedback> : null}
      </View>
      <View className={'gap-3 ' + (register ? 'mt-[54px]' : 'mt-[55px]')}>
        <Action label={register ? 'Продолжить' : 'Войти'} busy={busy} onPress={submit} />
        <ActionLink label={register ? 'У меня уже есть аккаунт' : 'Создать аккаунт'} onPress={onSwap} />
      </View>
    </FormPage>
  );
}

export function RegisterScreen({ navigation }: Props<'Register'>) {
  return <AccountForm register onBack={() => navigation.canGoBack() ? navigation.goBack() : navigation.replace('Welcome')}
    onSwap={() => navigation.replace('Login')} onSuccess={() => navigation.navigate('OnboardingName')} />;
}

export function LoginScreen({ navigation }: Props<'Login'>) {
  return <AccountForm register={false} onBack={() => navigation.canGoBack() ? navigation.goBack() : navigation.replace('Welcome')}
    onSwap={() => navigation.replace('Register')} onSuccess={() => navigation.reset({ index: 0, routes: [{ name: 'Main' }] })} />;
}

export function OnboardingNameScreen({ navigation }: Props<'OnboardingName'>) {
  const { profile, avatarDraft, setAvatarDraft, saveProfile } = useSession();
  const [name, setName] = useState(profile?.name ?? '');
  const { busy, error, run } = usePendingAction();

  const next = () => void run(async () => {
    await saveProfile({ name: name.trim(), ...(avatarDraft === undefined ? {} : { avatar: avatarDraft }) });
    setAvatarDraft(undefined);
    navigation.navigate('OnboardingBio');
  });

  return <FormPage onBack={() => navigation.goBack()}
    footer={<Action label="Продолжить" onPress={next} busy={busy} disabled={!name.trim()} />}>
    <FormIntro step={1} title="Как тебя зовут?" description="Участники увидят имя и фото после вступления." />
    <View className="mt-2 flex-row items-center gap-[18px]">
      <Avatar value={avatarDraft === undefined ? profile?.avatar : avatarDraft} />
      <ActionLink label="Изменить фото" onPress={() => navigation.navigate('AvatarPicker', { from: 'onboarding' })} />
    </View>
    <Field label="Имя" placeholder="Маша" value={name} onChangeText={setName} editable={!busy} maxLength={60} className="mt-[19px]" />
    {error ? <Feedback>{error}</Feedback> : null}
  </FormPage>;
}

export function OnboardingBioScreen({ navigation }: Props<'OnboardingBio'>) {
  const { profile, saveProfile } = useSession();
  const [bio, setBio] = useState(profile?.bio ?? '');
  const { busy, error, run } = usePendingAction();
  const next = () => void run(async () => {
    await saveProfile({ bio: bio.trim() });
    navigation.navigate('OnboardingInterests');
  });
  return (
    <FormPage wideGutter onBack={() => navigation.goBack()} footer={<>
      <Action label="Продолжить" tall busy={busy} onPress={next} />
      <ActionLink label="Заполню позже" centered onPress={() => { if (!busy) navigation.navigate('OnboardingInterests'); }} />
    </>}>
      <FormIntro step={2} title="Пара слов о себе" description="Расскажи о своих увлечениях. Это поможет начать разговор." />
      <Field label="О себе" placeholder="Люблю настолки и долгие прогулки" value={bio} onChangeText={setBio}
        editable={!busy} maxLength={160} multiline className="mt-[29px]" />
      <Paragraph className="mt-4 text-[13px] leading-[18px]">До 160 символов. Можно заполнить позже в профиле.</Paragraph>
      {error ? <Feedback>{error}</Feedback> : null}
    </FormPage>
  );
}

export function useInterestCatalog() {
  return useResource(adventureApi.getInterestCatalog);
}

export function InterestChoices({ catalog, selected, onChange, busy }: {
  catalog: ReturnType<typeof useInterestCatalog>; selected: number[]; onChange: (value: number[]) => void; busy: boolean;
}) {
  if (catalog.loading) return <Skeleton label="Загружаем интересы" />;
  if (catalog.error) return <StatusPanel title="Не удалось загрузить интересы" description="Проверьте интернет и повторите попытку.">
    <Action label="Повторить" onPress={catalog.retry} />
  </StatusPanel>;
  if (!catalog.data?.length) return <Paragraph>Список интересов пока пуст.</Paragraph>;
  return (
    <View className="flex-row flex-wrap gap-2">
      {catalog.data.map(({ id, name }) => {
        const active = selected.includes(id);
        return <Choice key={id} label={name} active={active} check disabled={busy}
          onPress={() => onChange(active ? selected.filter((item) => item !== id) : [...selected, id])} />;
      })}
    </View>
  );
}

export function OnboardingInterestsScreen({ navigation }: Props<'OnboardingInterests'>) {
  const { profile, saveProfile } = useSession();
  const [selected, setSelected] = useState(() => profile?.interests.map(({ id }) => id) ?? []);
  const catalog = useInterestCatalog();
  const { busy, error, run } = usePendingAction();
  const next = () => void run(async () => {
    await saveProfile({ interestIds: selected });
    navigation.navigate('LocationPermission');
  });

  return <FormPage onBack={() => navigation.goBack()}
    footer={<Action label="Продолжить" busy={busy} disabled={catalog.loading || !!catalog.error || !catalog.data} onPress={next} />}>
    <FormIntro step={3} title="Что тебе интересно?" description="Подберём встречи и пинги по твоим интересам." />
    <View className="mt-5"><InterestChoices catalog={catalog} selected={selected} onChange={setSelected} busy={busy} /></View>
    <View className="mt-8"><Hint title="Можно выбрать несколько" detail="Список можно изменить в профиле." icon={<HeartIcon />} /></View>
    {error ? <Feedback>{error}</Feedback> : null}
  </FormPage>;
}

export function AvatarPickerScreen({ navigation }: Props<'AvatarPicker'>) {
  const { setAvatarDraft } = useSession();
  const [error, setError] = useState('');

  async function choose() {
    setError('');
    try {
      const result = await launchImageLibraryAsync({
        mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6, base64: true,
      });
      if (result.canceled) return;
      const { base64, mimeType } = result.assets[0];
      const mime = base64?.startsWith('/9j/') ? 'image/jpeg'
        : base64?.startsWith('iVBORw0KGgo') ? 'image/png' : mimeType;
      if (!base64 || !mime || !['image/jpeg', 'image/png', 'image/webp'].includes(mime)) {
        setError('Выберите фото в формате JPEG, PNG или WebP.');
        return;
      }
      if (base64.length > 900_000) {
        setError('Фото слишком большое. Выберите изображение меньшего размера.');
        return;
      }
      setAvatarDraft('data:' + mime + ';base64,' + base64);
      navigation.goBack();
    } catch {
      setError('Не удалось открыть галерею. Попробуйте ещё раз.');
    }
  }

  return <FormPage wideGutter onBack={() => navigation.goBack()}
    footer={<Action label="Отмена" tone="secondary" onPress={() => navigation.goBack()} />}>
    <FormIntro title="Фото профиля" description="Выберите источник фотографии." />
    <View className="mt-[76px] gap-3">
      <Row title="Выбрать из галереи" icon={<AvatarIcon />} onPress={() => void choose()} />
      <Row title="Удалить фото" icon={<RemoveIcon />} onPress={() => { setAvatarDraft(null); navigation.goBack(); }} />
      {error ? <Feedback>{error}</Feedback> : null}
    </View>
  </FormPage>;
}
