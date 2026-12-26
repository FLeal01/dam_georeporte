import { Pressable, Text, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ReportStatus, statusInfo } from '../models/Report';
import { colors, radius, space } from '../theme/theme';

export function StatusBadge({ status }: { status: ReportStatus }) {
  const s = statusInfo[status];
  return (
    <View accessible accessibilityLabel={`Estado: ${s.label}`} style={[st.badge, { backgroundColor: s.bg }]}>
      <Ionicons name={s.icon} size={14} color={s.fg} accessibilityElementsHidden importantForAccessibility="no" />
      <Text maxFontSizeMultiplier={2} style={{ color: s.fg, fontWeight: '600' }}>{s.label}</Text>
    </View>
  );
}
export function Button({ title, label, onPress, selected, danger, disabled }: { title: string; label?: string; onPress: () => void; selected?: boolean; danger?: boolean; disabled?: boolean }) {
  const tone = danger ? colors.danger : colors.primary;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? title} accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      onPress={onPress} disabled={disabled}
      style={[st.btn, { borderColor: tone, backgroundColor: selected ? tone : colors.card, opacity: disabled ? 0.5 : 1 }]}>
      <Text maxFontSizeMultiplier={2} style={{ color: selected ? colors.onPrimary : tone, fontWeight: '600', textAlign: 'center' }}>{title}</Text>
    </Pressable>
  );
}
const st = StyleSheet.create({
  badge: { flexDirection: 'row', gap: space.xs, alignSelf: 'flex-start', paddingHorizontal: space.sm, paddingVertical: space.xs, borderRadius: radius.sm },
  btn: { minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.lg, borderWidth: 1.5, borderRadius: radius.md },
});
