import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../src/lib/auth';
import { colors, fonts } from '../src/theme';

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.paper },
          headerTintColor: colors.ink,
          headerTitleStyle: { fontFamily: fonts.chrome, fontWeight: '600' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.paper },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        <Stack.Screen name="sign-up" options={{ headerShown: false }} />
        <Stack.Screen name="create-profile" options={{ title: 'NEW BOX HOLDER' }} />
        <Stack.Screen name="write" options={{ title: 'WRITE A LETTER' }} />
        <Stack.Screen name="contacts" options={{ title: 'CORRESPONDENTS' }} />
        <Stack.Screen name="set-location" options={{ title: 'CHANGE OF ADDRESS' }} />
      </Stack>
    </AuthProvider>
  );
}
