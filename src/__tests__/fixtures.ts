import { Report, ReportStatus } from '../models/Report';

export const makeReport = (over: Partial<Report> = {}): Report => ({
  id: 'r1', title: 'Bache profundo', description: 'Ocupa medio carril de la calle',
  category: 'bache', priority: 'alta', status: 'pendiente', createdAt: '2026-12-20T14:00:00.000Z', ...over,
});
export const STATUSES: ReportStatus[] = ['pendiente', 'en_revision', 'resuelto', 'no_corresponde'];
