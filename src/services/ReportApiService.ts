import axios from 'axios';
import { File } from 'expo-file-system';
import { Report } from '../models/Report';
import { http } from './httpClient';

export const PAGE = 20;
type ReportDto = Pick<Report, 'id' | 'title' | 'description' | 'category' | 'priority' | 'status'> & {
  status_note: string | null; category_detail: string | null; photo_url: string | null; latitude: number | null; longitude: number | null; accuracy: number | null;
  address: string | null; temperature: number | null; weather_code: number | null; created_at: string;
};
const toDto = ({ photoUri, weatherCode, createdAt, statusNote, categoryDetail, ...r }: Report): ReportDto => ({
  ...r, status_note: statusNote || null, category_detail: categoryDetail ?? null, photo_url: photoUri ?? null, latitude: r.latitude ?? null, longitude: r.longitude ?? null,
  accuracy: r.accuracy ?? null, address: r.address ?? null, temperature: r.temperature ?? null,
  weather_code: weatherCode ?? null, created_at: createdAt,
});
const fromDto = (d: ReportDto): Report => ({
  id: d.id, title: d.title, description: d.description, category: d.category, priority: d.priority, status: d.status,
  photoUri: d.photo_url ?? undefined, latitude: d.latitude ?? undefined, longitude: d.longitude ?? undefined,
  accuracy: d.accuracy ?? undefined, address: d.address ?? undefined, temperature: d.temperature ?? undefined,
  weatherCode: d.weather_code ?? undefined, statusNote: d.status_note ?? undefined, categoryDetail: d.category_detail ?? undefined, createdAt: d.created_at,
});

export const reportApi = {
  async list(offset: number) {
    const { data } = await http.get('/rest/v1/reports', { params: { select: '*', order: 'created_at.desc', limit: PAGE, offset } });
    return (data as ReportDto[]).map(fromDto);
  },
  async search(q: string, signal: AbortSignal) {
    const { data } = await http.get('/rest/v1/reports', { signal, params: { select: '*', or: `(title.ilike.*${q}*,description.ilike.*${q}*)`, limit: PAGE } });
    return (data as ReportDto[]).map(fromDto);
  },
  async upsert(r: Report) {
    await http.post('/rest/v1/reports', toDto(r), { params: { on_conflict: 'id' }, headers: { Prefer: 'resolution=merge-duplicates' } });
  },
  // Devuelve false si el reporte ya no existe en el servidor
  async update(r: Report) {
    const { data } = await http.patch<ReportDto[]>('/rest/v1/reports', toDto(r), { params: { id: `eq.${r.id}` }, headers: { Prefer: 'return=representation' } });
    return data.length > 0;
  },
  async remove(id: string) {
    await http.delete('/rest/v1/reports', { params: { id: `eq.${id}` } });
  },
  async removePhoto(url: string) {
    await http.delete(`/storage/v1/object/photos/${url.split('/').pop()}`);
  },
  async uploadPhoto(uri: string) {
    const name = uri.split('/').pop()!;
    try {
      await http.post(`/storage/v1/object/photos/${name}`, await new File(uri).arrayBuffer(), { headers: { 'Content-Type': 'image/jpeg' }, timeout: 30000 });
    } catch (e) {
      // Si un intento anterior ya la subió, se reutiliza
      const data = axios.isAxiosError(e) ? (e.response?.data as { statusCode?: string; error?: string } | undefined) : undefined;
      if (data?.statusCode !== '409' && data?.error !== 'Duplicate') throw e;
    }
    return `${process.env.EXPO_PUBLIC_SUPABASE_URL}/storage/v1/object/public/photos/${name}`;
  },
};
