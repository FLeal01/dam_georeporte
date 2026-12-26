export type ReportStatus = 'pendiente' | 'en_revision' | 'resuelto' | 'no_corresponde';
export type Category = 'bache' | 'luminaria' | 'microbasural' | 'senaletica' | 'fuga_agua' | 'otro';
export interface Report {
  id: string; title: string; description: string; category: Category; categoryDetail?: string;
  priority: 'baja' | 'media' | 'alta'; status: ReportStatus; statusNote?: string;
  address?: string; photoUri?: string; latitude?: number; longitude?: number; accuracy?: number;
  temperature?: number; weatherCode?: number; createdAt: string;
}
export const statusInfo = {
  pendiente: { label: 'Pendiente', icon: 'time-outline', fg: '#92400E', bg: '#FEF3C7' },
  en_revision: { label: 'En revisión', icon: 'eye-outline', fg: '#1E40AF', bg: '#DBEAFE' },
  resuelto: { label: 'Resuelto', icon: 'checkmark-circle-outline', fg: '#166534', bg: '#DCFCE7' },
  no_corresponde: { label: 'No corresponde', icon: 'information-circle-outline', fg: '#374151', bg: '#E5E7EB' },
} as const;
export const categoryLabel: Record<Category, string> = {
  bache: 'Bache', luminaria: 'Luminaria apagada', microbasural: 'Microbasural',
  senaletica: 'Señalética dañada', fuga_agua: 'Fuga de agua', otro: 'Otros',
};

// Para "Otros" se muestra lo que escribió la persona
export const categoryText = (r: Report) =>
  r.category === 'otro' && r.categoryDetail ? `Otros: ${r.categoryDetail}` : categoryLabel[r.category];


// Códigos WMO que entrega Open-Meteo
export function weatherLabel(code?: number) {
  if (code == null) return '';
  if (code === 0) return 'Despejado';
  if (code <= 3) return 'Nublado';
  if (code <= 48) return 'Niebla';
  if (code <= 67) return 'Lluvia';
  if (code <= 77) return 'Nieve';
  if (code <= 82) return 'Chubascos';
  if (code <= 86) return 'Chubascos de nieve';
  return 'Tormenta';
}
