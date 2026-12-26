import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Report, ReportStatus } from '../models/Report';
import { PAGE, reportApi } from '../services/ReportApiService';
import { enrich } from '../services/EnrichmentService';
import { File } from 'expo-file-system';
import { notify } from '../services/notify';
import { errorMessage, isTransient } from '../services/httpClient';

type Op = { id: string; type: 'upsert' | 'update' | 'delete'; rev: number; failed?: boolean };
interface State {
  reports: Report[]; queue: Op[]; trash: string[]; filter: ReportStatus | null;
  syncing: boolean; hasMore: boolean; offset: number; error: string | null;
  setFilter: (f: ReportStatus | null) => void;
  save: (r: Report) => void;
  setStatus: (id: string, s: ReportStatus, note?: string) => void;
  remove: (id: string) => void;
  sync: () => Promise<void>;
  loadMore: () => Promise<void>;
}
let rev = Date.now();
const enqueue = (queue: Op[], id: string, type: Op['type']): Op[] => {
  // Una creación pendiente sigue siendo creación aunque se edite
  const creating = type === 'update' && queue.some((o) => o.id === id && o.type === 'upsert');
  return [...queue.filter((o) => o.id !== id), { id, type: creating ? 'upsert' : type, rev: ++rev }];
};

export const useReports = create<State>()(persist((set, get) => ({
  reports: [], queue: [], trash: [], filter: null, syncing: false, hasMore: false, offset: 0, error: null,
  setFilter: (filter) => set({ filter }),
  save: (r) => {
    const old = get().reports.find((x) => x.id === r.id)?.photoUri;
    set((s) => ({
      trash: old && old !== r.photoUri ? [...s.trash, old] : s.trash,
      reports: s.reports.some((x) => x.id === r.id) ? s.reports.map((x) => (x.id === r.id ? r : x)) : [r, ...s.reports],
      queue: enqueue(s.queue, r.id, s.reports.some((x) => x.id === r.id) ? 'update' : 'upsert'),
    }));
    get().sync();
  },
  setStatus: (id, status, note) => {
    const r = get().reports.find((x) => x.id === id);
    if (r) get().save({ ...r, status, statusNote: note !== undefined ? note : r.statusNote });
  },
  remove: (id) => {
    const old = get().reports.find((r) => r.id === id)?.photoUri;
    set((s) => ({ reports: s.reports.filter((r) => r.id !== id), queue: enqueue(s.queue, id, 'delete'), trash: old ? [...s.trash, old] : s.trash }));
    get().sync();
  },
  sync: async () => {
    if (get().syncing) return;
    set({ syncing: true, error: null });
    const done = new Set<number>();
    try {
      let op: Op | undefined;
      // Vuelve a leer la cola para incluir lo agregado durante el envío
      while ((op = get().queue.find((o) => !done.has(o.rev)))) {
        const { id, type, rev: current } = op;
        done.add(current);
        try {
          if (type === 'delete') await reportApi.remove(id);
          else {
            const local = get().reports.find((r) => r.id === id);
            if (local) {
              const extra = await enrich(local);
              if (local.photoUri?.startsWith('file:')) {
                extra.photoUri = await reportApi.uploadPhoto(local.photoUri);
                set((s) => ({ trash: [...s.trash, local.photoUri!] }));
              }
              const next = { ...local, ...extra };
              if (type === 'upsert') await reportApi.upsert(next);
              else if (!(await reportApi.update(next))) {
                set((s) => ({ reports: s.reports.filter((r) => r.id !== id), queue: s.queue.filter((o) => o.id !== id) }));
                notify('info', 'El reporte ya no existe en el servidor');
                continue;
              }
              set((s) => ({ reports: s.reports.map((r) => (r.id !== id ? r : { ...r, ...extra, photoUri: r.photoUri === local.photoUri ? extra.photoUri ?? r.photoUri : r.photoUri })) }));
            }
          }
          set((s) => ({ queue: s.queue.filter((o) => o.rev !== current) }));
        } catch (e) {
          if (isTransient(e)) throw e;
          set((s) => ({ queue: s.queue.map((o) => (o.rev === current ? { ...o, failed: true } : o)), error: errorMessage(e) }));
        }
      }
      // Solo se borran fotos cuando no quedan cambios pendientes que las usen
      if (!get().queue.length) for (const uri of get().trash) {
        try {
          if (!get().reports.some((r) => r.photoUri === uri)) {
            if (uri.startsWith('file:')) new File(uri).delete();
            else await reportApi.removePhoto(uri);
          }
        } catch (e) {
          if (isTransient(e)) throw e;
        }
        set((s) => ({ trash: s.trash.filter((t) => t !== uri) }));
      }
      const remote = await reportApi.list(0);
      set((s) => {
        const pending = new Set(s.queue.map((o) => o.id));
        const mine = s.reports.filter((r) => pending.has(r.id));
        return { reports: [...mine, ...remote.filter((r) => !pending.has(r.id))], hasMore: remote.length === PAGE, offset: remote.length };
      });
    } catch {
      set({ error: 'Sin conexión con el servidor. Se muestran los datos guardados.' });
    } finally {
      set({ syncing: false });
    }
    // Envía lo que se haya agregado mientras se descargaba la lista
    if (!get().error && get().queue.some((o) => !done.has(o.rev))) await get().sync();
  },
  loadMore: async () => {
    const { hasMore, syncing, offset } = get();
    if (!hasMore || syncing) return;
    set({ syncing: true });
    try {
      const next = await reportApi.list(offset);
      set((s) => ({ reports: [...s.reports, ...next.filter((n) => !s.reports.some((r) => r.id === n.id) && !s.queue.some((o) => o.id === n.id))], hasMore: next.length === PAGE, offset: offset + next.length }));
    } catch {
      set({ error: 'No se pudieron cargar más reportes.' });
    } finally {
      set({ syncing: false });
    }
  },
}), {
  name: 'reports-v2', storage: createJSONStorage(() => AsyncStorage),
  partialize: (s) => ({ reports: s.reports, queue: s.queue, trash: s.trash }),
}));
