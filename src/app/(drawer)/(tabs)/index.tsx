import { useEffect, useState } from 'react';
import { AccessibilityInfo, FlatList, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Network from 'expo-network';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../../../components/ui';
import { ReportCard, Skeleton } from '../../../components/ReportCard';
import { Category, categoryLabel, categoryText, statusInfo } from '../../../models/Report';
import { useReports } from '../../../stores/reportStore';
import { useRole } from '../../../stores/authStore';
import { useSearch } from '../../../useSearch';
import { colors, radius, space } from '../../../theme/theme';

function Chip({ title, label, selected, onPress }: { title: string; label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress}
      style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 22, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: selected ? colors.primary : colors.card }}>
      <Text maxFontSizeMultiplier={2} style={{ fontWeight: '600', color: selected ? colors.onPrimary : colors.primary }}>{title}</Text>
    </Pressable>
  );
}

export default function Reportes() {
  const { reports, filter, setFilter, queue, syncing, error, sync, loadMore } = useReports();
  const role = useRole();
  const offline = Network.useNetworkState().isConnected === false;
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  useSearch(query);
  const banner = offline ? 'Sin conexión' : error;
  // accessibilityLiveRegion solo existe en Android: el anuncio explícito funciona en las dos plataformas
  useEffect(() => { if (banner) AccessibilityInfo.announceForAccessibility(banner); }, [banner]);

  const q = query.trim().toLowerCase();
  const data = reports
    .filter((r) => (!filter || r.status === filter) && (!category || r.category === category)
      && `${r.title} ${r.description} ${categoryText(r)}`.toLowerCase().includes(q))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const filtering = !!(query || filter || category);
  const clear = () => { setQuery(''); setFilter(null); setCategory(null); };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {!!banner && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ padding: space.md, backgroundColor: colors.offline, color: colors.onPrimary }}>{banner}</Text>}
      <TextInput value={query} onChangeText={setQuery} placeholder="Buscar reportes" placeholderTextColor={colors.muted} accessibilityLabel="Buscar reportes"
        style={{ margin: space.lg, marginBottom: space.sm, minHeight: 48, paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: colors.card, color: colors.text }} />
      <Text accessibilityRole="header" style={{ marginHorizontal: space.lg, fontWeight: '600', color: colors.text }}>Categoría</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingVertical: space.sm, gap: space.sm, alignItems: 'center' }}>
        <Chip title="Todas" label="Todas las categorías" selected={!category} onPress={() => setCategory(null)} />
        {(Object.keys(categoryLabel) as Category[]).map((c) => (
          <Chip key={c} title={categoryLabel[c]} label={`Categoría: ${categoryLabel[c]}`} selected={category === c} onPress={() => setCategory(category === c ? null : c)} />
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg }}>
        <Text style={{ color: colors.muted, flexShrink: 1 }}>
          Mostrando {data.length} de {reports.length}{filter ? ` · Estado: ${statusInfo[filter].label}` : ''}
        </Text>
        {filtering && <Pressable accessibilityRole="button" accessibilityLabel="Limpiar filtros" onPress={clear} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ color: colors.primary, fontWeight: '600' }}>Limpiar filtros</Text>
        </Pressable>}
      </View>
      <FlatList data={data} keyExtractor={(r) => r.id} onEndReached={loadMore} style={{ flex: 1 }}
        refreshControl={<RefreshControl refreshing={syncing} onRefresh={sync} />}
        contentContainerStyle={{ padding: space.lg, paddingBottom: 96, gap: space.md }}
        ListEmptyComponent={syncing && !reports.length ? <Skeleton />
          : !reports.length ? (
            <View style={{ gap: space.md }}>
              {role === 'vecino' ? <Button title="Crear primer reporte" selected onPress={() => router.navigate('/nuevo')} /> : <Text>Aún no hay reportes.</Text>}
              {error && <Button title="Reintentar" onPress={sync} />}
            </View>
          ) : <Button title="Sin resultados. Limpiar búsqueda y filtros" onPress={clear} />}
        renderItem={({ item }) => {
          const op = queue.find((o) => o.id === item.id);
          return <ReportCard report={item} note={op && (op.failed ? 'Error al enviar' : 'Pendiente de envío')} />;
        }} />
      {role === 'vecino' && <Pressable accessibilityRole="button" accessibilityLabel="Nuevo reporte" onPress={() => router.navigate('/nuevo')}
        style={{ position: 'absolute', right: space.lg, bottom: space.lg, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 4 }}>
        <Ionicons name="add" size={32} color={colors.onPrimary} accessibilityElementsHidden importantForAccessibility="no" />
      </Pressable>}
    </View>
  );
}
