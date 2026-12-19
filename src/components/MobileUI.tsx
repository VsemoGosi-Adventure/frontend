import { useState } from 'react';
import type { ReactNode } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';
import { Screen } from './ui';
import BackIcon from '../../assets/figma/mobile/ic_back.svg';
import Chevron from '../../assets/figma/mobile/chevron.svg';
import Eye from '../../assets/figma/mobile/eye.svg';
import Check from '../../assets/figma/mobile/check.svg';
import AvatarIcon from '../../assets/figma/mobile/avatar-picker.svg';

export function Heading({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <Text accessibilityRole="header" className={'font-bold text-[34px] leading-[38px] tracking-[-1px] text-ink ' + className}>{children}</Text>;
}

export function Paragraph({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <Text className={'font-sans text-base leading-[23px] text-muted ' + className}>{children}</Text>;
}

export function BackButton({ onPress }: { onPress: () => void }) {
  return <IconButton label="Назад" onPress={onPress}><BackIcon /></IconButton>;
}

export function IconButton({ label, onPress, children, primary = false, disabled = false }: {
  label: string; onPress: () => void; children: ReactNode; primary?: boolean; disabled?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled}
      onPress={onPress} className={'h-12 w-12 items-center justify-center rounded-input web:focus-visible:ring-2 web:focus-visible:ring-green ' + (primary ? 'bg-lime' : 'bg-white') + (disabled ? ' opacity-50' : '')}>
      {children}
    </Pressable>
  );
}

export function Action({ label, onPress, tone = 'primary', busy = false, tall = false, disabled = false }: {
  label: string; onPress: () => void; tone?: 'primary' | 'secondary' | 'danger'; busy?: boolean; tall?: boolean; disabled?: boolean;
}) {
  const tones = { primary: 'bg-lime', secondary: 'bg-white', danger: 'bg-warm' };
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ busy, disabled: busy || disabled }} disabled={busy || disabled}
      onPress={onPress} className={'items-center justify-center rounded-card px-4 py-2 web:focus-visible:ring-2 web:focus-visible:ring-green ' + (tall ? 'min-h-14 ' : 'min-h-[52px] ') + tones[tone] + (busy || disabled ? ' opacity-60' : '')}>
      <Text className={'text-center font-medium text-[15px] ' + (tone === 'danger' ? 'text-rust' : 'text-ink')}>{busy ? 'Подождите…' : label}</Text>
    </Pressable>
  );
}

export function ActionLink({ label, onPress, centered = false }: { label: string; onPress: () => void; centered?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress}
    className={'min-h-12 justify-center rounded-input web:focus-visible:ring-2 web:focus-visible:ring-green ' + (centered ? 'items-center' : 'self-start')}>
    <Text className="font-medium text-[15px] text-green">{label}</Text>
  </Pressable>;
}

export function FormPage({ children, footer, onBack, wideGutter = false }: {
  children: ReactNode; footer?: ReactNode; onBack?: () => void; wideGutter?: boolean;
}) {
  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerClassName={wideGutter ? 'grow px-6 pb-3' : 'grow px-5 pb-3'} keyboardShouldPersistTaps="handled">
          {onBack ? <View className="mt-3"><BackButton onPress={onBack} /></View> : null}
          {children}
          {footer ? <View className="mt-auto gap-2 pt-6">{footer}</View> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

export function FormIntro({ title, description, step, context }: { title: string; description?: string; step?: number; context?: string }) {
  return (
    <>
      {step ? <View accessibilityLabel={'Шаг ' + step + ' из 3'} className="mt-1 flex-row gap-2">
        {[1, 2, 3].map((index) => <View key={index} className={'h-1 flex-1 rounded-full ' + (index <= step ? 'bg-lime' : 'bg-line')} />)}
      </View> : null}
      {step || context ? <Text className={'font-medium text-[13px] leading-[18px] text-green ' + (step ? 'mt-[7px]' : 'mt-[15px]')}>{step ? 'Шаг ' + step + ' из 3' : context}</Text> : null}
      <Heading className={step || context ? 'mt-1.5' : 'mt-[15px]'}>{title}</Heading>
      {description ? <Paragraph className="mt-3">{description}</Paragraph> : null}
    </>
  );
}

export function Field({ label, error, password, multiline, className = '', ...input }: TextInputProps & {
  label: string; error?: string; password?: boolean; className?: string;
}) {
  const [revealed, setRevealed] = useState(false);
  return (
    <View className={'gap-[5px] ' + className}>
      <Text className="font-medium text-[13px] leading-[18px] text-ink">{label}</Text>
      <View className={'flex-row items-center rounded-input web:focus-within:ring-2 web:focus-within:ring-green ' + (error ? 'bg-warm ' : 'bg-white ') + (multiline ? 'min-h-24' : 'min-h-[54px]')}>
        <TextInput {...input} accessibilityLabel={label} multiline={multiline} secureTextEntry={password && !revealed}
          placeholderTextColor="#526052" textAlignVertical={multiline ? 'top' : 'center'}
          className={'min-w-0 flex-1 px-[14px] font-sans text-[15px] text-ink web:outline-none ' + (multiline ? 'min-h-24 py-3.5' : 'h-[52px]')} />
        {password ? <Pressable accessibilityRole="button" accessibilityLabel={revealed ? 'Скрыть пароль' : 'Показать пароль'}
          onPress={() => setRevealed(!revealed)} className="h-12 w-12 items-center justify-center rounded-input web:focus-visible:ring-2 web:focus-visible:ring-green"><Eye /></Pressable> : null}
      </View>
      {error ? <Feedback>{error}</Feedback> : null}
    </View>
  );
}

export function Feedback({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="alert" accessibilityLiveRegion="polite" className="font-sans text-[13px] leading-[18px] text-rust">{children}</Text>;
}

export function Avatar({ value, size = 'large' }: { value?: string | null; size?: 'large' | 'small' }) {
  const shape = size === 'large' ? 'h-[72px] w-[72px] rounded-[24px]' : 'h-8 w-8 rounded-full';
  if (!value) return <View className={shape + ' items-center justify-center bg-soft'}><AvatarIcon /></View>;
  const imageShape = size === 'large' ? '!h-[72px] !w-[72px] rounded-[24px]' : '!h-8 !w-8 rounded-full';
  return <Image source={value === 'demo' ? require('../../assets/figma/onboarding-name/asset.jpg') : { uri: value }} className={imageShape} resizeMode="cover" />;
}

export function Row({ title, detail, icon, unread, highlight, onPress }: {
  title: string; detail?: string; icon: ReactNode; unread?: boolean; highlight?: boolean; onPress?: () => void;
}) {
  const inner = (
    <>
      <View className={'h-10 w-10 items-center justify-center rounded-input ' + (highlight ? 'bg-lime' : 'bg-soft')}>{icon}</View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-bold text-[15px] leading-5 text-ink">{title}</Text>
        {detail ? <Text className="font-sans text-[13px] leading-[17px] text-muted">{detail}</Text> : null}
      </View>
      {onPress ? <View className="w-[18px] items-center justify-center"><Chevron /></View> : null}
      {unread ? <View className="absolute right-[14px] top-[13px] h-2 w-2 rounded-full bg-green" /> : null}
    </>
  );
  const classes = 'min-h-[68px] flex-row items-center gap-3 rounded-card bg-white px-3 py-2.5';
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={unread ? title + ', непрочитано. ' + (detail ?? '') : undefined}
    onPress={onPress} className={classes + ' web:focus-visible:ring-2 web:focus-visible:ring-green'}>{inner}</Pressable> : <View className={classes}>{inner}</View>;
}

export function Hint({ title, detail, icon }: { title: string; detail: string; icon: ReactNode }) {
  return (
    <View className="flex-row items-start gap-3 rounded-card bg-soft p-[14px]">
      {icon}
      <View className="min-w-0 flex-1 gap-1">
        <Text className="font-bold text-sm leading-[19px] text-ink">{title}</Text>
        <Text className="font-sans text-[13px] leading-[18px] text-muted">{detail}</Text>
      </View>
    </View>
  );
}

export function Choice({ label, active, onPress, icon, check = false, disabled = false }: {
  label: string; active: boolean; onPress: () => void; icon?: ReactNode; check?: boolean; disabled?: boolean;
}) {
  return (
    <Pressable accessibilityRole={check ? 'checkbox' : 'button'} aria-checked={check ? active : undefined}
      accessibilityState={check ? { checked: active, disabled } : { selected: active, disabled }} disabled={disabled} onPress={onPress}
      className="min-h-12 justify-center rounded-input web:focus-visible:ring-2 web:focus-visible:ring-green">
      <View className={'min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-input px-3 ' + (active ? 'bg-lime' : 'bg-white')}>
        {check && active ? <Check width={14} height={14} /> : icon}
        <Text className="font-medium text-[13px] text-ink">{label}</Text>
      </View>
    </Pressable>
  );
}

export function Skeleton({ label, map = false }: { label: string; map?: boolean }) {
  return <View accessibilityRole="progressbar" accessibilityLabel={label} className="gap-3">
    {map ? <View className="h-[264px] rounded-[20px] bg-soft" /> : null}
    <View className="h-[76px] rounded-card bg-soft" />
    <View className="h-[76px] rounded-card bg-soft" />
  </View>;
}

export function StatusPanel({ title, description, icon, children }: { title: string; description: string; icon?: ReactNode; children?: ReactNode }) {
  return <View className="gap-4">
    {icon ? <View className="h-16 w-16 items-center justify-center rounded-card bg-soft">{icon}</View> : null}
    <Text accessibilityRole="header" className="font-bold text-[26px] leading-[29px] text-ink">{title}</Text>
    <Paragraph>{description}</Paragraph>
    {children}
  </View>;
}
