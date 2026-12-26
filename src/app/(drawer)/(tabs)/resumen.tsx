import { typography } from '../../../theme/theme';
import { Text, View } from 'react-native';
import { Category, categoryLabel, ReportStatus, statusInfo } from '../../../models/Report';
import { useReports } from '../../../stores/reportStore';

export default function Resumen() {
  const reports = useReports((s) => s.reports);
  return (
    <View style={{ padding: 24, gap: 12 }}>
      {(Object.keys(statusInfo) as ReportStatus[]).map((k) => (
        <Text key={k} style={{ fontSize: 18 }}>{statusInfo[k].label}: {reports.filter((r) => r.status === k).length}</Text>
      ))}
      <Text accessibilityRole="header" style={typography.heading}>Por categoría</Text>
      {(Object.keys(categoryLabel) as Category[]).map((c) => (
        <Text key={c}>{categoryLabel[c]}: {reports.filter((r) => r.category === c).length}</Text>
      ))}
    </View>
  );
}
