import { z } from 'zod';
import { taxYearSchema } from './tax-year.schema';

const optionalMoneySchema = z.number().min(0, 'Amount cannot be negative').default(0);

export const t4SlipFormSchema = z.object({
  employerName: z
    .string()
    .trim()
    .min(2, 'Employer name must be at least 2 characters')
    .max(120, 'Employer name must be at most 120 characters'),
  taxYear: taxYearSchema,
  slipDate: z.coerce.date(),
  employmentIncome: z.number().positive('Employment income must be greater than 0'),
  incomeTaxDeducted: optionalMoneySchema,
  cppContributions: optionalMoneySchema,
  cpp2Contributions: optionalMoneySchema,
  eiPremiums: optionalMoneySchema,
  rppContributions: optionalMoneySchema,
  unionDues: optionalMoneySchema,
  charitableDonations: optionalMoneySchema,
  employerHealthPremiums: optionalMoneySchema,
});

export type T4SlipFormInput = z.infer<typeof t4SlipFormSchema>;
