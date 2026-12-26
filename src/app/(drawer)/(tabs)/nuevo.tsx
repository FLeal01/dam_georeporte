import { router } from 'expo-router';
import { ReportForm } from '../../../components/ReportForm';

export default function Nuevo() {
  return <ReportForm onSaved={() => router.navigate('/')} />;
}
