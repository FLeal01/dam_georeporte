import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useRole } from '../../../stores/authStore';
import { colors } from '../../../theme/theme';

const tabs = [['index', 'Reportes', 'list'], ['nuevo', 'Nuevo', 'add-circle'], ['resumen', 'Resumen', 'stats-chart']] as const;

export default function TabsLayout() {
  const role = useRole();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary }}>
      {tabs.map(([name, title, icon]) => (
        <Tabs.Screen key={name} name={name} options={{
          title, tabBarAccessibilityLabel: name === 'nuevo' ? 'Nuevo reporte' : title, href: name === 'nuevo' && role === 'municipio' ? null : undefined, // el municipio no crea reportes
          tabBarIcon: ({ color, size }) => <Ionicons name={icon} color={color} size={size} />,
        }} />
      ))}
    </Tabs>
  );
}
