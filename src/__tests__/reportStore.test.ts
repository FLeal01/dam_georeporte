jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../services/ReportApiService', () => ({
  PAGE: 20,
  reportApi: { list: jest.fn(), upsert: jest.fn(), update: jest.fn(), remove: jest.fn(), uploadPhoto: jest.fn(), removePhoto: jest.fn(), search: jest.fn() },
}));
jest.mock('../services/EnrichmentService', () => ({ enrich: jest.fn() }));
jest.mock('../services/httpClient', () => ({
  isTransient: (e: { transient?: boolean }) => !!e?.transient,
  errorMessage: () => 'No se pudo enviar el cambio.',
}));
jest.mock('../services/notify', () => ({ notify: jest.fn() }));
const mockDelete = jest.fn();
jest.mock('expo-file-system', () => ({ File: jest.fn().mockImplementation(() => ({ delete: mockDelete })) }));

import { reportApi } from '../services/ReportApiService';
import { enrich } from '../services/EnrichmentService';
import { notify } from '../services/notify';
import { useReports } from '../stores/reportStore';
import { makeReport } from './fixtures';

const api = reportApi as jest.Mocked<typeof reportApi>;
const realSync = useReports.getState().sync;
const transient = { transient: true };
const permanent = { transient: false };

beforeEach(() => {
  jest.clearAllMocks();
  useReports.setState({ reports: [], queue: [], trash: [], filter: null, syncing: false, hasMore: false, offset: 0, error: null, sync: realSync });
  api.list.mockResolvedValue([]);
  api.upsert.mockResolvedValue(undefined);
  api.update.mockResolvedValue(true);
  api.remove.mockResolvedValue(undefined);
  api.uploadPhoto.mockResolvedValue('https://storage.test/foto.jpg');
  (enrich as jest.Mock).mockResolvedValue({});
});

// Para mirar la cola antes de que la sincronización la vacíe
const withoutSync = () => useReports.setState({ sync: jest.fn() });

describe('Cola de envío: qué se encola', () => {
  beforeEach(withoutSync);

  it('un reporte nuevo se guarda y entra como creación', () => {
    useReports.getState().save(makeReport());
    const s = useReports.getState();
    expect(s.reports).toHaveLength(1);
    expect(s.queue).toEqual([expect.objectContaining({ id: 'r1', type: 'upsert' })]);
  });

  it('editar un reporte ya enviado entra como actualización', () => {
    useReports.setState({ reports: [makeReport()] });
    useReports.getState().save(makeReport({ title: 'Título nuevo' }));
    expect(useReports.getState().queue).toEqual([expect.objectContaining({ id: 'r1', type: 'update' })]);
  });

  it('editar una creación pendiente sigue siendo creación (no se duplica ni cambia de tipo)', () => {
    useReports.getState().save(makeReport());
    useReports.getState().save(makeReport({ title: 'Cambiado antes de enviarse' }));
    const { queue, reports } = useReports.getState();
    expect(queue).toHaveLength(1);
    expect(queue[0].type).toBe('upsert');
    expect(reports[0].title).toBe('Cambiado antes de enviarse');
  });

  it('varias ediciones del mismo reporte dejan una sola operación', () => {
    useReports.setState({ reports: [makeReport()] });
    useReports.getState().save(makeReport({ title: 'Uno aquí' }));
    useReports.getState().save(makeReport({ title: 'Dos aquí' }));
    expect(useReports.getState().queue).toHaveLength(1);
  });

  it('eliminar quita el reporte, encola el borrado y marca su foto para limpiar', () => {
    useReports.setState({ reports: [makeReport({ photoUri: 'https://storage.test/a.jpg' })] });
    useReports.getState().remove('r1');
    const s = useReports.getState();
    expect(s.reports).toHaveLength(0);
    expect(s.queue).toEqual([expect.objectContaining({ id: 'r1', type: 'delete' })]);
    expect(s.trash).toContain('https://storage.test/a.jpg');
  });

  it('cambiar el estado guarda la nota; sin nota conserva la anterior; con texto vacío la borra', () => {
    useReports.setState({ reports: [makeReport()] });
    useReports.getState().setStatus('r1', 'no_corresponde', 'Corresponde a Vialidad');
    expect(useReports.getState().reports[0]).toMatchObject({ status: 'no_corresponde', statusNote: 'Corresponde a Vialidad' });
    useReports.getState().setStatus('r1', 'en_revision');
    expect(useReports.getState().reports[0].statusNote).toBe('Corresponde a Vialidad');
    useReports.getState().setStatus('r1', 'resuelto', '');
    expect(useReports.getState().reports[0].statusNote).toBe('');
  });
});

describe('Cola de envío: sincronización', () => {
  it('envía creaciones, actualizaciones y borrados, y vacía la cola', async () => {
    useReports.setState({
      reports: [makeReport({ id: 'nuevo' }), makeReport({ id: 'editado' })],
      queue: [{ id: 'nuevo', type: 'upsert', rev: 1 }, { id: 'editado', type: 'update', rev: 2 }, { id: 'borrado', type: 'delete', rev: 3 }],
    });
    api.list.mockResolvedValue([makeReport({ id: 'remoto' })]);
    await useReports.getState().sync();
    expect(api.upsert).toHaveBeenCalledWith(expect.objectContaining({ id: 'nuevo' }));
    expect(api.update).toHaveBeenCalledWith(expect.objectContaining({ id: 'editado' }));
    expect(api.remove).toHaveBeenCalledWith('borrado');
    const s = useReports.getState();
    expect(s.queue).toHaveLength(0);
    expect(s.reports.map((r) => r.id)).toEqual(['remoto']);
    expect(s.syncing).toBe(false);
  });

  it('sin conexión conserva la cola y avisa', async () => {
    useReports.setState({ reports: [makeReport()], queue: [{ id: 'r1', type: 'upsert', rev: 1 }] });
    api.upsert.mockRejectedValue(transient);
    await useReports.getState().sync();
    const s = useReports.getState();
    expect(s.queue).toHaveLength(1);
    expect(s.queue[0].failed).toBeUndefined();
    expect(s.error).toMatch(/Sin conexión/);
    expect(s.reports).toHaveLength(1);
    expect(s.syncing).toBe(false);
  });

  it('un rechazo definitivo marca la operación con error y sigue con las demás', async () => {
    useReports.setState({
      reports: [makeReport({ id: 'malo' }), makeReport({ id: 'bueno' })],
      queue: [{ id: 'malo', type: 'upsert', rev: 1 }, { id: 'bueno', type: 'upsert', rev: 2 }],
    });
    api.upsert.mockImplementation(async (r) => { if (r.id === 'malo') throw permanent; });
    await useReports.getState().sync();
    const { queue, error } = useReports.getState();
    expect(queue).toEqual([expect.objectContaining({ id: 'malo', failed: true })]);
    expect(error).toBe('No se pudo enviar el cambio.');
    expect(api.upsert).toHaveBeenCalledTimes(2);
  });

  it('si el reporte ya no existe en el servidor lo quita y avisa', async () => {
    useReports.setState({ reports: [makeReport()], queue: [{ id: 'r1', type: 'update', rev: 1 }] });
    api.update.mockResolvedValue(false);
    await useReports.getState().sync();
    expect(useReports.getState().queue).toHaveLength(0);
    expect(notify).toHaveBeenCalledWith('info', expect.stringContaining('ya no existe'));
  });

  it('sube la foto local, guarda la dirección de la foto en línea y borra la copia del teléfono', async () => {
    useReports.setState({ reports: [makeReport({ photoUri: 'file:///local/foto.jpg' })], queue: [{ id: 'r1', type: 'upsert', rev: 1 }] });
    await useReports.getState().sync();
    expect(api.uploadPhoto).toHaveBeenCalledWith('file:///local/foto.jpg');
    expect(api.upsert).toHaveBeenCalledWith(expect.objectContaining({ photoUri: 'https://storage.test/foto.jpg' }));
    expect(mockDelete).toHaveBeenCalledTimes(1);
    expect(useReports.getState().trash).toHaveLength(0);
  });

  it('completa dirección y clima antes de enviar', async () => {
    (enrich as jest.Mock).mockResolvedValue({ address: 'Calle 123', temperature: 14 });
    useReports.setState({ reports: [makeReport({ latitude: -39.6, longitude: -72.3 })], queue: [{ id: 'r1', type: 'upsert', rev: 1 }] });
    await useReports.getState().sync();
    expect(api.upsert).toHaveBeenCalledWith(expect.objectContaining({ address: 'Calle 123', temperature: 14 }));
  });

  it('dos sincronizaciones simultáneas no envían el reporte dos veces', async () => {
    useReports.setState({ reports: [makeReport()], queue: [{ id: 'r1', type: 'upsert', rev: 1 }] });
    await Promise.all([useReports.getState().sync(), useReports.getState().sync()]);
    expect(api.upsert).toHaveBeenCalledTimes(1);
  });

  it('un reporte pendiente no es pisado por la lista del servidor', async () => {
    useReports.setState({ reports: [makeReport({ title: 'Versión local' })], queue: [{ id: 'r1', type: 'update', rev: 1 }] });
    api.update.mockRejectedValue(transient);
    api.list.mockResolvedValue([makeReport({ title: 'Versión del servidor' })]);
    await useReports.getState().sync();
    expect(useReports.getState().reports[0].title).toBe('Versión local');
  });
});
