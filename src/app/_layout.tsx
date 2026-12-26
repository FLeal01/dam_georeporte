import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Toast from 'react-native-toast-message';
import { useAutoSync } from '../hooks';
import { useAuth } from '../stores/authStore';

export default function Root() {
  const { session, ready, init } = useAuth();
  useEffect(() => init(), [init]);
  useAutoSync();
  if (!ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{ headerBackTitle: 'Volver' }}>
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
          <Stack.Screen name="reporte/[id]" options={{ title: 'Detalle' }} />
          <Stack.Screen name="reporte/editar/[id]" options={{ title: 'Editar reporte' }} />
        </Stack.Protected>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="login" options={{ title: 'GeoReporte' }} />
          <Stack.Screen name="registro" options={{ title: 'Crear cuenta' }} />
        </Stack.Protected>
      </Stack>
      <Toast />
    </GestureHandlerRootView>
  );
}
