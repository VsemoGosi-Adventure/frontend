import '../global.css';
import { useCallback, useState } from 'react';
import {
  useFonts, GolosText_400Regular, GolosText_500Medium, GolosText_600SemiBold, GolosText_700Bold, GolosText_800ExtraBold,
} from '@expo-google-fonts/golos-text';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNavigationContainerRef, getFocusedRouteNameFromRoute, NavigationContainer, StackActions } from '@react-navigation/native';
import type { LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SessionProvider } from './navigation/AppSession';
import { BottomBar, type MainTab } from './navigation/BottomBar';
import { PushNotifications } from './navigation/PushNotifications';
import type { MainTabParamList, RootStackParamList } from './navigation/types';
import { AvatarPickerScreen, LoginScreen, OnboardingBioScreen, OnboardingInterestsScreen, OnboardingNameScreen, RegisterScreen, WelcomeScreen } from './screens/AuthScreens';
import { ChatsScreen, ExploreScreen, NotificationsScreen, ProfileScreen } from './screens/MainScreens';
import { LeaveMeetingScreen, MeetingConfirmedScreen, MeetingOpenScreen, MeetingProtectedScreen, PingCreateScreen, PingReviewScreen, PingSentScreen } from './screens/FlowScreens';
import { MeetingChatScreen } from './screens/MeetingChatScreen';
import { DistrictScreen, EditInterestsScreen, EditProfileScreen, FiltersScreen, LocationPermissionScreen, LocationSettingsScreen, LogoutScreen, NotificationSettingsScreen, SearchScreen } from './screens/SettingsScreens';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<MainTabParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['avantura://'],
  config: {
    screens: {
      Welcome: '', Register: 'register', Login: 'login',
      Main: { screens: { Explore: 'map', Chats: 'chats', Notifications: 'notifications', Profile: 'profile' } },
      District: 'district', Search: 'search', Filters: 'filters',
    },
  },
};

function MainTabs() {
  return (
    <Tabs.Navigator screenOptions={{ headerShown: false }} tabBar={() => null}>
      <Tabs.Screen name="Explore" component={ExploreScreen} />
      <Tabs.Screen name="Chats" component={ChatsScreen} />
      <Tabs.Screen name="Notifications" component={NotificationsScreen} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

function Router() {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<string>();
  const syncTab = useCallback(() => {
    const main = navigationRef.getRootState()?.routes.find((route) => route.name === 'Main');
    setActiveTab(main ? getFocusedRouteNameFromRoute(main) ?? 'Explore' : undefined);
  }, []);
  const selectTab = useCallback((screen: MainTab) => {
    if (!navigationRef.isReady()) return;
    const state = navigationRef.getRootState();
    if (!state) return;
    if (state.routes[state.index].name !== 'Main' && state.routes.some(({ name }) => name === 'Main')) {
      navigationRef.dispatch(StackActions.popTo('Main', { screen }));
    } else {
      navigationRef.navigate('Main', { screen });
    }
  }, []);
  const openMeeting = useCallback((id: string) => {
    if (navigationRef.isReady()) navigationRef.navigate('MeetingOpen', { id });
  }, []);
  return (
    <>
    <PushNotifications ready={ready} onOpenMeeting={openMeeting} />
    <NavigationContainer ref={navigationRef} onReady={() => { syncTab(); setReady(true); }} onStateChange={syncTab}
      linking={linking} documentTitle={{ formatter: () => 'Авантюра' }}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'none' }} initialRouteName="Welcome">
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="OnboardingName" component={OnboardingNameScreen} />
          <Stack.Screen name="OnboardingBio" component={OnboardingBioScreen} />
          <Stack.Screen name="OnboardingInterests" component={OnboardingInterestsScreen} />
          <Stack.Screen name="AvatarPicker" component={AvatarPickerScreen} />
          <Stack.Screen name="LocationPermission" component={LocationPermissionScreen} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} />
          <Stack.Screen name="EditInterests" component={EditInterestsScreen} />
          <Stack.Screen name="NotificationSettings" component={NotificationSettingsScreen} />
          <Stack.Screen name="Logout" component={LogoutScreen} />
          <Stack.Screen name="MeetingConfirmed" component={MeetingConfirmedScreen} />
          <Stack.Screen name="MeetingProtected" component={MeetingProtectedScreen} />
          <Stack.Screen name="MeetingChat" component={MeetingChatScreen} />
        <Stack.Screen name="LeaveMeeting" component={LeaveMeetingScreen} />
          <Stack.Screen name="PingCreate" component={PingCreateScreen} />
        <Stack.Screen name="PingReview" component={PingReviewScreen} />
          <Stack.Screen name="PingSent" component={PingSentScreen} />
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="District" component={DistrictScreen} />
        <Stack.Screen name="Search" component={SearchScreen} />
        <Stack.Screen name="Filters" component={FiltersScreen} />
        <Stack.Screen name="LocationSettings" component={LocationSettingsScreen} />
        <Stack.Screen name="MeetingOpen" component={MeetingOpenScreen} />
      </Stack.Navigator>
    </NavigationContainer>
    {ready ? <BottomBar activeTab={activeTab} onSelect={selectTab} /> : null}
    </>
  );
}

export default function App() {
  const [loaded, fontError] = useFonts({ GolosText_400Regular, GolosText_500Medium, GolosText_600SemiBold, GolosText_700Bold, GolosText_800ExtraBold });
  if (!loaded && !fontError) return <View className="flex-1 bg-canvas" />;
  if (fontError) return <View className="flex-1 items-center justify-center bg-canvas px-5"><Text accessibilityRole="alert">Не удалось загрузить шрифт приложения.</Text></View>;
  return (
    <View className="flex-1 bg-soft">
      <View className="w-full flex-1 self-center bg-canvas web:max-w-[480px]">
        <SafeAreaProvider>
          <SessionProvider>
            <StatusBar style="dark" />
            <Router />
          </SessionProvider>
        </SafeAreaProvider>
      </View>
    </View>
  );
}
