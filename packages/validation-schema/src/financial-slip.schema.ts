import { z } from 'zod';
import { financialTypeSchema } from './enums';
import { taxYearSchema } from './tax-year.schema';

export const taxSlipTypeSchema = z.enum(['T4', 'T3', 'T5', 'T4A', 'T2202', 'RRSP', 'T4FHSA']);

export const createFinancialSlipEntrySchema = z.object({
  type: financialTypeSchema,
  category: z
    .string()
    .trim()
    .min(3, 'Category must be at least 3 characters')
    .max(80, 'Category must be at most 80 characters'),
  amount: z.number().positive('Amount must be positive'),
  currency: z.string().length(3, 'Currency must be a 3-letter code').default('CAD'),
});

export const createFinancialSlipSchema = z.object({
  entityId: z.string().uuid('Invalid entity ID'),
  type: taxSlipTypeSchema,
  employerName: z
    .string()
    .trim()
    .min(2, 'Employer name must be at least 2 characters')
    .max(120, 'Employer name must be at most 120 characters'),
  taxYear: taxYearSchema,
  slipDate: z.coerce.date(),
  sourceDocumentId: z.string().uuid('Invalid source document ID').optional(),
  entries: z
    .array(createFinancialSlipEntrySchema)
    .min(1, 'At least one entry is required for a slip'),
});

export type CreateFinancialSlipInput = z.infer<typeof createFinancialSlipSchema>;
