import { Alert, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Network from 'expo-network';
import { Drawer } from 'expo-router/drawer';
import { Button } from '../../components/ui';
import { statusInfo, ReportStatus } from '../../models/Report';
import { notify } from '../../services/notify';
import { useReports } from '../../stores/reportStore';
import { useAuth, useRole } from '../../stores/authStore';
import { logout } from '../../services/session';
import { colors } from '../../theme/theme';

export default function DrawerLayout() {
  const { filter, setFilter, sync, syncing, queue, reports } = useReports();
  const profile = useAuth((s) => s.profile);
  const role = useRole();
  const offline = Network.useNetworkState().isConnected === false;
  const manualSync = async () => {
    await sync();
    const { error } = useReports.getState();
    notify(error ? 'error' : 'success', error ?? 'Sincronización completa');
  };

  return (
    <Drawer
      screenOptions={({ navigation }) => ({
        title: 'GeoReporte',
        headerTintColor: colors.primary,
        // Botón propio: el de fábrica lo lee el lector de pantalla en inglés
        headerLeft: () => (
          <Pressable accessibilityRole="button" accessibilityLabel="Abrir menú de filtros y opciones" onPress={() => navigation.toggleDrawer()}
            style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="menu" size={26} color={colors.primary} accessibilityElementsHidden importantForAccessibility="no" />
          </Pressable>
        ),
      })}
      drawerContent={({ navigation }) => {
        const pick = (f: ReportStatus | null) => { setFilter(f); navigation.closeDrawer(); };
        return (
          <View style={{ padding: 16, paddingTop: 56, gap: 12 }}>
            <Button title="Cerrar menú" label="Cerrar menú y volver a los reportes" onPress={() => navigation.closeDrawer()} />
            <Text accessibilityRole="header" style={{ fontWeight: '700', fontSize: 17 }}>{profile ? `${profile.first_name} ${profile.last_name}`.trim() : 'Mi cuenta'}</Text>
            <Text>{role === 'municipio' ? 'Municipio' : 'Vecino'}</Text>
            <Text accessibilityRole="header" style={{ fontWeight: '600' }}>Filtrar por estado</Text>
            <Button title="Todos" label="Estado: Todos" selected={!filter} onPress={() => pick(null)} />
            {(Object.keys(statusInfo) as ReportStatus[]).map((k) => (
              <Button key={k} title={statusInfo[k].label} label={`Estado: ${statusInfo[k].label}`} selected={filter === k} onPress={() => pick(k)} />
            ))}
            <Button title={syncing ? 'Sincronizando…' : `Sincronizar (${queue.length} pendientes)`} disabled={syncing} onPress={manualSync} />
            <Text>Red: {offline ? 'sin conexión' : 'en línea'}. Reportes en caché: {reports.length}.</Text>
            <Button title="Limpiar caché" danger onPress={() => Alert.alert('Limpiar caché', 'Los reportes pendientes de envío se conservan.', [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Limpiar', style: 'destructive', onPress: () => useReports.setState((s) => ({ reports: s.reports.filter((r) => s.queue.some((o) => o.id === r.id)), offset: 0, hasMore: false })) },
            ])} />
            <Button title="Cerrar sesión" onPress={logout} />
          </View>
        );
      }}>
      <Drawer.Screen name="(tabs)" options={{ title: 'GeoReporte' }} />
    </Drawer>
  );
}
