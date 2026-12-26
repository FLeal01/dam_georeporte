import { colors } from '../theme/theme';
import { statusInfo } from '../models/Report';

// Razón de contraste de WCAG 2.1
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe('Contraste de texto (WCAG 1.4.3, mínimo 4,5:1)', () => {
  it.each([
    ['texto sobre tarjeta', colors.text, colors.card],
    ['texto sobre fondo', colors.text, colors.bg],
    ['texto secundario sobre fondo', colors.muted, colors.bg],
    ['texto secundario sobre tarjeta', colors.muted, colors.card],
    ['texto sobre botón principal', colors.onPrimary, colors.primary],
    ['azul principal sobre tarjeta', colors.primary, colors.card],
    ['error sobre tarjeta', colors.danger, colors.card],
    ['error sobre fondo', colors.danger, colors.bg],
    ['banner sin conexión', colors.onPrimary, colors.offline],
  ])('%s', (_nombre, fg, bg) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(Object.entries(statusInfo))('etiqueta del estado %s', (_estado, s) => {
    expect(ratio(s.fg, s.bg)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('Contraste de componentes (WCAG 1.4.11, mínimo 3:1)', () => {
  it('el borde de los campos se distingue de la tarjeta y del fondo', () => {
    expect(ratio(colors.border, colors.card)).toBeGreaterThanOrEqual(3);
    expect(ratio(colors.border, colors.bg)).toBeGreaterThanOrEqual(3);
  });
});
