import { can } from '../domain/permissions';
import { makeReport, STATUSES } from './fixtures';

describe('Permisos del vecino', () => {
  it('puede crear reportes', () => expect(can('vecino', 'create')).toBe(true));

  it.each(STATUSES)('editar y eliminar solo si está pendiente (estado: %s)', (status) => {
    const esperado = status === 'pendiente';
    expect(can('vecino', 'edit', makeReport({ status }))).toBe(esperado);
    expect(can('vecino', 'delete', makeReport({ status }))).toBe(esperado);
  });

  it.each(STATUSES)('nunca cambia el estado (estado: %s)', (status) => {
    expect(can('vecino', 'changeStatus', makeReport({ status }))).toBe(false);
  });
});

describe('Permisos del municipio', () => {
  it('no crea ni edita reportes', () => {
    expect(can('municipio', 'create')).toBe(false);
    STATUSES.forEach((status) => expect(can('municipio', 'edit', makeReport({ status }))).toBe(false));
  });

  it.each(STATUSES)('cambia el estado en cualquier caso (estado: %s)', (status) => {
    expect(can('municipio', 'changeStatus', makeReport({ status }))).toBe(true);
  });

  it.each(STATUSES)('elimina solo reportes resueltos (estado: %s)', (status) => {
    expect(can('municipio', 'delete', makeReport({ status }))).toBe(status === 'resuelto');
  });

  it('sin un reporte no puede eliminar', () => expect(can('municipio', 'delete')).toBe(false));
});
