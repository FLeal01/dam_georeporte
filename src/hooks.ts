import { useEffect } from 'react';
import { AppState } from 'react-native';
import * as Network from 'expo-network';
import { useReports } from './stores/reportStore';
import { useAuth } from './stores/authStore';

// Solo sincroniza con sesión iniciada: al entrar, al reconectar y al volver a la app
export function useAutoSync() {
  const uid = useAuth((s) => s.session?.user.id);
  useEffect(() => {
    if (!uid) return;
    const sync = () => useReports.getState().sync();
    sync();
    const net = Network.addNetworkStateListener((s) => { if (s.isConnected) sync(); });
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') sync(); });
    return () => { net.remove(); app.remove(); };
  }, [uid]);
}
