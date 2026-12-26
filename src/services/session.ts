import { Alert } from 'react-native';
import { supabase } from './supabase';
import { notify } from './notify';
import { useReports } from '../stores/reportStore';

export function logout() {
  const pending = useReports.getState().queue.length;
  const run = async () => {
    useReports.setState({ reports: [], queue: [], trash: [], offset: 0, hasMore: false, error: null });
    await supabase.auth.signOut({ scope: 'local' });
    notify('success', 'Sesión cerrada con éxito', 3000);
  };
  if (!pending) return run();
  Alert.alert('Hay cambios sin enviar', `Tienes ${pending} cambios pendientes. Si cierras sesión se perderán.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Cerrar sesión', style: 'destructive', onPress: run },
  ]);
}
