import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { categoryText, Report, statusInfo } from '../models/Report';
import { colors, radius, space, typography } from '../theme/theme';
import { StatusBadge } from './ui';

const hidden = { accessible: false, importantForAccessibility: 'no', accessibilityElementsHidden: true } as const;

export function ReportCard({ report: r, note }: { report: Report; note?: string }) {
  const date = new Date(r.createdAt).toLocaleDateString('es-CL');
  // La tarjeta se lee como un solo elemento, no como fragmentos sueltos
  const label = `${r.title}. Estado: ${statusInfo[r.status].label}. ${categoryText(r)}. Prioridad ${r.priority}. ${date}.${note ? ` ${note}.` : ''}`;
  return (
    <Pressable accessible accessibilityRole="button" accessibilityLabel={label} accessibilityHint="Abre el detalle del reporte"
      onPress={() => router.push(`/reporte/${r.id}`)} style={s.card}>
      {r.photoUri
        ? <Image source={{ uri: r.photoUri }} style={s.thumb} {...hidden} />
        : <View style={[s.thumb, s.empty]} {...hidden}><Ionicons name="image-outline" size={28} color={colors.muted} /></View>}
      <View style={{ flex: 1, gap: space.xs }}>
        <Text numberOfLines={4} style={typography.heading}>{r.title}</Text>
        <StatusBadge status={r.status} />
        <Text style={s.meta}>{categoryText(r)}, prioridad {r.priority}</Text>
        <Text style={s.meta}>{date}</Text>
        {note && <Text style={s.meta}>{note}</Text>}
      </View>
    </Pressable>
  );
}
export function Skeleton() {
  return (
    <View accessible accessibilityLabel="Cargando reportes" style={{ gap: space.md }}>
      {[1, 2, 3].map((i) => <View key={i} style={s.skeleton} />)}
    </View>
  );
}
const s = StyleSheet.create({
  card: { flexDirection: 'row', gap: space.md, backgroundColor: colors.card, borderRadius: radius.lg, padding: space.md },
  thumb: { width: 80, height: 80, borderRadius: radius.md },
  empty: { backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  meta: { color: colors.muted },
  skeleton: { height: 104, borderRadius: radius.lg, backgroundColor: colors.border, opacity: 0.5 },
});
