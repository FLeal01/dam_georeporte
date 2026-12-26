import { Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ReportForm } from '../../../components/ReportForm';
import { useReports } from '../../../stores/reportStore';

export default function Editar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const report = useReports((s) => s.reports.find((r) => r.id === id));
  return report ? <ReportForm report={report} onSaved={() => router.back()} /> : <Text style={{ padding: 24 }}>Este reporte ya no existe.</Text>;
}
