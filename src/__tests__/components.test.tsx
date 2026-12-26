jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Button, StatusBadge } from '../components/ui';
import { ReportCard, Skeleton } from '../components/ReportCard';
import { makeReport } from './fixtures';

describe('Button (accesibilidad)', () => {
  it('se anuncia como botón con su nombre', async () => {
    await render(<Button title="Guardar reporte" onPress={() => {}} />);
    expect(screen.getByRole('button', { name: 'Guardar reporte' })).toBeOnTheScreen();
  });

  it('anuncia que está seleccionado', async () => {
    await render(<Button title="Resuelto" selected onPress={() => {}} />);
    expect(screen.getByRole('button', { name: 'Resuelto' })).toBeSelected();
  });

  it('anuncia que está deshabilitado y no responde al toque', async () => {
    const onPress = jest.fn();
    await render(<Button title="Guardar reporte" disabled onPress={onPress} />);
    const boton = screen.getByRole('button', { name: 'Guardar reporte' });
    expect(boton).toBeDisabled();
    await fireEvent.press(boton);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('puede anunciar un nombre más descriptivo que su texto visible', async () => {
    await render(<Button title="Bache" label="Categoría: Bache" onPress={() => {}} />);
    expect(screen.getByRole('button', { name: 'Categoría: Bache' })).toBeOnTheScreen();
  });

  it('responde al toque cuando está habilitado', async () => {
    const onPress = jest.fn();
    await render(<Button title="Entrar" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('StatusBadge', () => {
  it.each([
    ['pendiente', 'Estado: Pendiente'], ['en_revision', 'Estado: En revisión'],
    ['resuelto', 'Estado: Resuelto'], ['no_corresponde', 'Estado: No corresponde'],
  ] as const)('el estado %s se lee como "%s"', async (status, etiqueta) => {
    await render(<StatusBadge status={status} />);
    expect(screen.getByLabelText(etiqueta)).toBeOnTheScreen();
  });
});

describe('ReportCard (accesibilidad)', () => {
  it('se lee como un solo botón con título, estado, categoría, prioridad y fecha', async () => {
    await render(<ReportCard report={makeReport({ title: 'Bache en la esquina' })} />);
    const tarjeta = screen.getByRole('button', { name: /Bache en la esquina/ });
    const etiqueta = tarjeta.props.accessibilityLabel as string;
    expect(etiqueta).toContain('Estado: Pendiente');
    expect(etiqueta).toContain('Bache');
    expect(etiqueta).toContain('Prioridad alta');
    expect(tarjeta.props.accessibilityHint).toBe('Abre el detalle del reporte');
  });

  it('incluye "Pendiente de envío" cuando hay un cambio sin enviar', async () => {
    await render(<ReportCard report={makeReport()} note="Pendiente de envío" />);
    expect(screen.getByRole('button').props.accessibilityLabel).toContain('Pendiente de envío');
  });

  it('en "Otros" lee lo que escribió la persona', async () => {
    await render(<ReportCard report={makeReport({ category: 'otro', categoryDetail: 'Árbol caído' })} />);
    expect(screen.getByRole('button').props.accessibilityLabel).toContain('Otros: Árbol caído');
  });

  it('abre el detalle del reporte al tocarla', async () => {
    await render(<ReportCard report={makeReport({ id: 'abc' })} />);
    await fireEvent.press(screen.getByRole('button'));
    expect(router.push).toHaveBeenCalledWith('/reporte/abc');
  });
});

describe('Skeleton', () => {
  it('se anuncia como "Cargando reportes"', async () => {
    await render(<Skeleton />);
    expect(screen.getByLabelText('Cargando reportes')).toBeOnTheScreen();
  });
});
