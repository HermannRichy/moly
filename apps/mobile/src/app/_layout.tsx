import { ClerkProvider } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { CLERK_PUBLISHABLE_KEY } from '@/config';
import { GameProvider } from '@/store/Game';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Robinco: require('@/assets/fonts/Robinco.otf'),
    'Switzer-Regular': require('@/assets/fonts/Switzer-Regular.otf'),
    'Switzer-Medium': require('@/assets/fonts/Switzer-Medium.otf'),
    'Switzer-Semibold': require('@/assets/fonts/Switzer-Semibold.otf'),
    'Switzer-Bold': require('@/assets/fonts/Switzer-Bold.otf'),
  });

  if (!loaded && !error) return null;

  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} tokenCache={tokenCache}>
      <ThemeProvider>
        <GameProvider>
          <Shell />
        </GameProvider>
      </ThemeProvider>
    </ClerkProvider>
  );
}

function Shell() {
  const { t } = useTheme();

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <>
      <StatusBar style={t.name === 'sombre' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg }, animation: 'ios_from_right', animationDuration: 280 }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="connexion" options={{ animation: 'fade' }} />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="accueil" options={{ animation: 'fade', animationDuration: 180 }} />
        <Stack.Screen name="carte" options={{ animation: 'fade', animationDuration: 180 }} />
        <Stack.Screen name="ligue" options={{ animation: 'fade', animationDuration: 180 }} />
        <Stack.Screen name="revisions" options={{ animation: 'fade', animationDuration: 180 }} />
        <Stack.Screen name="profil" options={{ animation: 'fade', animationDuration: 180 }} />
        <Stack.Screen name="reglages" />
        <Stack.Screen name="expressions" />
        <Stack.Screen name="boutique" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="energie" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="lecon/[id]" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
        <Stack.Screen name="revision" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
        <Stack.Screen name="defi/[act]" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
        <Stack.Screen name="resultat" options={{ animation: 'fade_from_bottom', gestureEnabled: false }} />
        <Stack.Screen name="serie" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="coffre" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="credits" />
        <Stack.Screen name="admin/index" />
        <Stack.Screen name="admin/[id]" />
      </Stack>
    </>
  );
}
