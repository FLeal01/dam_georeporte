import { Report } from '../models/Report';

export type Role = 'vecino' | 'municipio';
export type Action = 'create' | 'edit' | 'changeStatus' | 'delete';

// Reglas de negocio: la base de datos las aplica de verdad; esto muestra u oculta acciones
export function can(role: Role, action: Action, report?: Report): boolean {
  if (role === 'vecino') {
    if (action === 'create') return true;
    if (action === 'edit' || action === 'delete') return !report || report.status === 'pendiente';
    return false;
  }
  if (action === 'changeStatus') return true;
  if (action === 'delete') return report?.status === 'resuelto';
  return false;
}
