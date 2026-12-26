import { useEffect } from 'react';
import { reportApi } from './services/ReportApiService';
import { useReports } from './stores/reportStore';

// Debounce de 400 ms y cancelación de la solicitud anterior
export function useSearch(query: string) {
  useEffect(() => {
    const q = query.replace(/[,()*%]/g, ' ').trim();
    if (q.length < 3) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const found = await reportApi.search(q, controller.signal);
        useReports.setState((s) => ({
          reports: [...s.reports, ...found.filter((f) => !s.reports.some((r) => r.id === f.id) && !s.queue.some((o) => o.id === f.id))],
        }));
      } catch {} // Sin red o cancelada: queda la búsqueda local
    }, 400);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);
}
