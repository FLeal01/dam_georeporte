import { reportSchema } from '../domain/reportSchema';

const valid = { title: 'Bache grande', description: 'Hay un bache en la calle', category: 'bache', priority: 'media' };
const errorsOf = (data: unknown) => {
  const r = reportSchema.safeParse(data);
  return r.success ? [] : r.error.issues.map((i) => String(i.path[0]));
};

describe('Validación del formulario de reportes', () => {
  it('acepta un reporte completo', () => expect(reportSchema.safeParse(valid).success).toBe(true));

  it('rechaza un título corto', () => expect(errorsOf({ ...valid, title: 'Hoyo' })).toContain('title'));

  it('rechaza una descripción corta', () => expect(errorsOf({ ...valid, description: 'Corta' })).toContain('description'));

  it('ignora los espacios al contar caracteres', () => {
    expect(errorsOf({ ...valid, title: '  ab   ' })).toContain('title');
  });

  it('exige elegir una categoría válida', () => {
    expect(errorsOf({ ...valid, category: undefined })).toContain('category');
    expect(errorsOf({ ...valid, category: 'otra-cosa' })).toContain('category');
  });

  it('exige una prioridad válida', () => expect(errorsOf({ ...valid, priority: 'urgente' })).toContain('priority'));

  describe('categoría "Otros"', () => {
    const otro = { ...valid, category: 'otro' };
    it('exige especificarla', () => expect(errorsOf(otro)).toContain('categoryDetail'));
    it('rechaza una especificación demasiado corta', () => {
      expect(errorsOf({ ...otro, categoryDetail: 'ab' })).toContain('categoryDetail');
    });
    it('rechaza una especificación hecha solo de espacios', () => {
      expect(errorsOf({ ...otro, categoryDetail: '     ' })).toContain('categoryDetail');
    });
    it('acepta una especificación válida', () => {
      expect(reportSchema.safeParse({ ...otro, categoryDetail: 'Árbol caído' }).success).toBe(true);
    });
    it('en otras categorías no pide la especificación', () => {
      expect(errorsOf({ ...valid, categoryDetail: '' })).not.toContain('categoryDetail');
    });
  });
});
