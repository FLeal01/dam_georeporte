import { useState } from 'react';
import { Alert, Image, ScrollView, Text, TextInput } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { notify } from '../../services/notify';
import { Button, StatusBadge } from '../../components/ui';
import { categoryText, ReportStatus, statusInfo, weatherLabel } from '../../models/Report';
import { can } from '../../domain/permissions';
import { useReports } from '../../stores/reportStore';
import { useRole } from '../../stores/authStore';
import { colors, radius, typography } from '../../theme/theme';

// Estados que abren el recuadro de nota. Los demás se aplican de inmediato.
const NOTE_STATES: ReportStatus[] = ['en_revision', 'no_corresponde'];

export default function Detalle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { reports, setStatus, remove } = useReports();
  const role = useRole();
  const [pending, setPending] = useState<ReportStatus | null>(null);
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState<string | null>(null);
  const r = reports.find((x) => x.id === id);
  if (!r) return <Text style={{ padding: 24 }}>Este reporte ya no existe.</Text>;

  const required = pending === 'no_corresponde';
  const apply = (status: ReportStatus, text: string) => {
    setStatus(r.id, status, text);
    setPending(null);
    setNoteError(null);
    notify('success', 'Estado actualizado');
  };
  const choose = (k: ReportStatus) => {
    if (NOTE_STATES.includes(k)) {
      setPending(k);
      setNote(r.statusNote ?? '');
      setNoteError(null);
    } else {
      apply(k, ''); // pendiente o resuelto: sin nota, y se borra la anterior
    }
  };
  const confirm = () => {
    const text = note.trim();
    if (required && text.length < 5) return setNoteError('Escribe a quién corresponde (mínimo 5 caracteres).');
    apply(pending!, text);
  };
  const confirmDelete = () => Alert.alert('Eliminar reporte', 'No se puede deshacer.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: () => { router.back(); remove(r.id); notify('success', 'Reporte eliminado'); } },
  ]);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text accessibilityRole="header" style={typography.title}>{r.title}</Text>
      {r.photoUri && <Image source={{ uri: r.photoUri }} accessibilityLabel={`Foto del reporte: ${r.title}`} style={{ height: 220, borderRadius: radius.md }} />}
      <StatusBadge status={r.status} />
      {!!r.statusNote && !pending && <Text>Nota del municipio: {r.statusNote}</Text>}
      <Text>{categoryText(r)}, prioridad {r.priority}</Text>
      <Text>{r.description}</Text>
      <Text>{r.address ?? 'Sin dirección registrada'}</Text>
      {r.temperature != null && <Text>{r.temperature} °C, {weatherLabel(r.weatherCode)}</Text>}
      {r.address && <Text>Dirección © colaboradores de OpenStreetMap</Text>}
      {r.latitude != null && <Text>{r.latitude.toFixed(5)}, {r.longitude?.toFixed(5)}</Text>}
      {can(role, 'changeStatus', r) && (
        <>
          <Text accessibilityRole="header" style={{ fontWeight: '600' }}>Cambiar estado</Text>
          {(Object.keys(statusInfo) as ReportStatus[]).map((k) => (
            <Button key={k} title={statusInfo[k].label} selected={(pending ?? r.status) === k} onPress={() => choose(k)} />
          ))}
          {pending && (
            <>
              <Text style={{ fontWeight: '600' }}>
                {required ? 'A quién corresponde (obligatorio)' : 'Nota para el vecino (opcional)'}
              </Text>
              <TextInput value={note} onChangeText={setNote} multiline accessibilityLabel={required ? 'Nota obligatoria: a quién corresponde' : 'Nota opcional para el vecino'}
                style={{ minHeight: 72, padding: 12, borderWidth: 1, borderColor: noteError ? colors.danger : colors.border, borderRadius: radius.md, backgroundColor: colors.card }} />
              {noteError && <Text accessibilityRole="alert" style={{ color: colors.danger }}>{noteError}</Text>}
              <Button title={`Confirmar: ${statusInfo[pending].label}`} selected onPress={confirm} />
              <Button title="Cancelar" onPress={() => { setPending(null); setNoteError(null); }} />
            </>
          )}
        </>
      )}
      {can(role, 'edit', r) && <Button title="Editar reporte" onPress={() => router.push(`/reporte/editar/${r.id}`)} />}
      {can(role, 'delete', r) && <Button title="Eliminar reporte" danger onPress={confirmDelete} />}
    </ScrollView>
  );
}
