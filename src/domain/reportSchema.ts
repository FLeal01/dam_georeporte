import { z } from 'zod';

// Validación del formulario de reportes (se usa en ReportForm y en las pruebas)
export const reportSchema = z.object({
  title: z.string().trim().min(5, 'Escribe al menos 5 caracteres'),
  description: z.string().trim().min(10, 'Describe el problema (mínimo 10 caracteres)'),
  category: z.enum(['bache', 'luminaria', 'microbasural', 'senaletica', 'fuga_agua', 'otro'], { message: 'Elige una categoría' }),
  categoryDetail: z.string().trim().optional(),
  priority: z.enum(['baja', 'media', 'alta']),
}).refine((v) => v.category !== 'otro' || (v.categoryDetail ?? '').length >= 3,
  { message: 'Especifica la categoría (mínimo 3 caracteres)', path: ['categoryDetail'] });

export type ReportFormValues = z.infer<typeof reportSchema>;
