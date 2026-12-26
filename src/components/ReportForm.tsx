import { useState } from 'react';
import { AccessibilityInfo, Image, ScrollView, Text, TextInput, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as Crypto from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { notify } from '../services/notify';
import { Button } from './ui';
import { reportSchema, ReportFormValues } from '../domain/reportSchema';
import { categoryLabel, Category, Report } from '../models/Report';
import { useServices } from '../services/container';
import { useReports } from '../stores/reportStore';
import { colors, radius } from '../theme/theme';

type Values = ReportFormValues;

export function ReportForm({ report, onSaved }: { report?: Report; onSaved: () => void }) {
  const { peripherals } = useServices();
  const save = useReports((s) => s.save);
  const [initialPhoto] = useState(report?.photoUri);
  const [photoUri, setPhoto] = useState(report?.photoUri);
  const [pos, setPos] = useState(report?.latitude != null ? { latitude: report.latitude, longitude: report.longitude!, accuracy: report.accuracy } : undefined);
  const [busy, setBusy] = useState(false);
  const { control, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(reportSchema),
    defaultValues: report ?? { title: '', description: '', priority: 'media' },
  });
  const category = watch('category');

  const run = async (task: () => Promise<void>, message: string) => {
    setBusy(true);
    try { await task(); } catch { notify('error', message); } finally { setBusy(false); }
  };
  const photo = (source: 'camera' | 'gallery') => run(async () => {
    const uri = await peripherals.getPhoto(source);
    if (uri) { setPhoto(uri); AccessibilityInfo.announceForAccessibility('Foto agregada al reporte'); }
  }, 'No se pudo obtener la foto. Prueba con una imagen de tu galería.');
  const locate = () => run(async () => {
    const p = await peripherals.getPosition();
    if (p) { setPos(p); AccessibilityInfo.announceForAccessibility('Ubicación agregada al reporte'); }
  }, 'No se pudo obtener la ubicación. Vuelve a intentarlo.');

  const submit = handleSubmit(async (values) => {
    // GPS automático al registrar; si falla, se guarda sin ubicación
    const where = pos ?? (report ? undefined : await peripherals.getPosition().catch(() => null));
    save({
      ...report, ...values,
      categoryDetail: values.category === 'otro' ? values.categoryDetail : undefined,
      ...where,
      // Sin cambio de foto se conserva la actual (puede haberse subido mientras se editaba)
      photoUri: photoUri === initialPhoto ? report?.photoUri : photoUri,
      // Si cambia la ubicación, se vuelven a consultar dirección y clima
      ...(report && where && (where.latitude !== report.latitude || where.longitude !== report.longitude)
        ? { address: undefined, temperature: undefined, weatherCode: undefined } : {}),
      id: report?.id ?? Crypto.randomUUID(),
      status: report?.status ?? 'pendiente',
      createdAt: report?.createdAt ?? new Date().toISOString(),
    });
    reset(report ? values : undefined);
    if (!report) { setPhoto(undefined); setPos(undefined); }
    notify('success', 'Reporte guardado en el teléfono');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onSaved();
  }, (errs) => {
    // Anuncia los errores: un lector de pantalla no los ve aparecer solos
    const msgs = Object.values(errs).map((e) => e?.message).filter(Boolean).join('. ');
    AccessibilityInfo.announceForAccessibility(`Hay campos con errores. ${msgs}`);
  });

  const text = (name: 'title' | 'description' | 'categoryDetail', label: string) => (
    <Controller control={control} name={name} render={({ field }) => (
      <View style={{ gap: 4 }}>
        <Text style={{ fontWeight: '600' }}>{label}</Text>
        <TextInput value={field.value ?? ''} onChangeText={field.onChange} onBlur={field.onBlur} multiline={name === 'description'} accessibilityLabel={label}
          style={{ minHeight: name === 'description' ? 96 : 48, textAlignVertical: 'top', padding: 12, borderWidth: 1, borderRadius: radius.md, borderColor: errors[name] ? colors.danger : colors.border, backgroundColor: colors.card }} />
        {errors[name] && <Text accessibilityRole="alert" style={{ color: colors.danger }}>{errors[name]?.message}</Text>}
      </View>
    )} />
  );
  const choice = <T extends string>(name: 'category' | 'priority', label: string, options: [T, string][]) => (
    <Controller control={control} name={name} render={({ field }) => (
      <View style={{ gap: 4 }}>
        <Text style={{ fontWeight: '600' }}>{label}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {options.map(([v, t]) => <Button key={v} title={t} label={`${label}: ${t}`} selected={field.value === v} onPress={() => field.onChange(v)} />)}
        </View>
        {errors[name] && <Text accessibilityRole="alert" style={{ color: colors.danger }}>{errors[name]?.message}</Text>}
      </View>
    )} />
  );

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 16 }}>
      {text('title', 'Título')}
      {text('description', 'Descripción')}
      {choice('category', 'Categoría', Object.entries(categoryLabel) as [Category, string][])}
      {category === 'otro' && text('categoryDetail', 'Especifica la categoría')}
      {choice('priority', 'Prioridad', [['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']])}
      {photoUri && <Image source={{ uri: photoUri }} accessibilityLabel="Foto del reporte" style={{ height: 200, borderRadius: radius.md }} />}
      <Button title="Tomar foto" disabled={busy} onPress={() => photo('camera')} />
      <Button title="Elegir de la galería" disabled={busy} onPress={() => photo('gallery')} />
      <Button title={busy ? 'Procesando…' : pos ? 'Actualizar ubicación' : 'Agregar ubicación'} disabled={busy} onPress={locate} />
      {pos && <Text>{pos.latitude.toFixed(5)}, {pos.longitude.toFixed(5)} (±{Math.round(pos.accuracy ?? 0)} m)</Text>}
      <Button title="Guardar reporte" selected disabled={busy || isSubmitting} onPress={submit} />
    </ScrollView>
  );
}
