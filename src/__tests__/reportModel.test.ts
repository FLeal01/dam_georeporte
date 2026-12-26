import { categoryLabel, categoryText, statusInfo, weatherLabel } from '../models/Report';
import { makeReport, STATUSES } from './fixtures';

describe('categoryText', () => {
  it('muestra el nombre de la categoría', () => {
    expect(categoryText(makeReport({ category: 'bache' }))).toBe('Bache');
  });
  it('en "Otros" muestra lo que escribió la persona', () => {
    expect(categoryText(makeReport({ category: 'otro', categoryDetail: 'Árbol caído' }))).toBe('Otros: Árbol caído');
  });
  it('en "Otros" sin detalle muestra solo "Otros"', () => {
    expect(categoryText(makeReport({ category: 'otro' }))).toBe('Otros');
  });
  it('todas las categorías tienen nombre', () => {
    expect(Object.keys(categoryLabel)).toHaveLength(6);
  });
});

describe('statusInfo', () => {
  it('define los cuatro estados con etiqueta e icono', () => {
    STATUSES.forEach((s) => {
      expect(statusInfo[s].label).toBeTruthy();
      expect(statusInfo[s].icon).toBeTruthy();
    });
  });
});

describe('weatherLabel', () => {
  it.each([
    [undefined, ''], [0, 'Despejado'], [2, 'Nublado'], [45, 'Niebla'], [61, 'Lluvia'],
    [71, 'Nieve'], [81, 'Chubascos'], [85, 'Chubascos de nieve'], [95, 'Tormenta'],
  ])('código %s → "%s"', (code, texto) => {
    expect(weatherLabel(code as number | undefined)).toBe(texto);
  });
});
