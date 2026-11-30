import { z } from 'zod';
import { taxYearSchema } from './tax-year.schema';

const optionalMoneySchema = z.number().min(0, 'Amount cannot be negative').default(0);
const optionalMonthsSchema = z
  .number()
  .int('Months must be a whole number')
  .min(0, 'Months cannot be negative')
  .max(12, 'Months cannot exceed 12')
  .default(0);

const issuerNameSchema = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `${label} must be at least 2 characters`)
    .max(120, `${label} must be at most 120 characters`);

export const t3SlipFormSchema = z
  .object({
    issuerName: issuerNameSchema('Trust / Fund name'),
    taxYear: taxYearSchema,
    slipDate: z.coerce.date(),
    capitalGains: optionalMoneySchema,
    taxableEligibleDividends: optionalMoneySchema,
    taxableOtherDividends: optionalMoneySchema,
    otherIncome: optionalMoneySchema,
    foreignNonBusinessIncome: optionalMoneySchema,
    dividendTaxCreditEligible: optionalMoneySchema,
    dividendTaxCreditOther: optionalMoneySchema,
    foreignNonBusinessIncomeTaxPaid: optionalMoneySchema,
  })
  .refine(
    data =>
      data.capitalGains > 0 ||
      data.taxableEligibleDividends > 0 ||
      data.taxableOtherDividends > 0 ||
      data.otherIncome > 0 ||
      data.foreignNonBusinessIncome > 0 ||
      data.dividendTaxCreditEligible > 0 ||
      data.dividendTaxCreditOther > 0 ||
      data.foreignNonBusinessIncomeTaxPaid > 0,
    {
      message: 'Enter at least one T3 amount greater than 0',
      path: ['capitalGains'],
    }
  );

export type T3SlipFormInput = z.infer<typeof t3SlipFormSchema>;

export const t5SlipFormSchema = z
  .object({
    issuerName: issuerNameSchema('Payer / Institution name'),
    taxYear: taxYearSchema,
    slipDate: z.coerce.date(),
    interestFromCanadianSources: optionalMoneySchema,
    taxableEligibleDividends: optionalMoneySchema,
    taxableOtherDividends: optionalMoneySchema,
    foreignIncome: optionalMoneySchema,
    otherIncome: optionalMoneySchema,
    dividendTaxCreditEligible: optionalMoneySchema,
    dividendTaxCreditOther: optionalMoneySchema,
    foreignTaxPaid: optionalMoneySchema,
  })
  .refine(
    data =>
      data.interestFromCanadianSources > 0 ||
      data.taxableEligibleDividends > 0 ||
      data.taxableOtherDividends > 0 ||
      data.foreignIncome > 0 ||
      data.otherIncome > 0 ||
      data.dividendTaxCreditEligible > 0 ||
      data.dividendTaxCreditOther > 0 ||
      data.foreignTaxPaid > 0,
    {
      message: 'Enter at least one T5 amount greater than 0',
      path: ['interestFromCanadianSources'],
    }
  );

export type T5SlipFormInput = z.infer<typeof t5SlipFormSchema>;

export const t4aSlipFormSchema = z
  .object({
    issuerName: issuerNameSchema('Payer name'),
    taxYear: taxYearSchema,
    slipDate: z.coerce.date(),
    feesForServices: optionalMoneySchema,
    selfEmployedCommissions: optionalMoneySchema,
    pensionOrSuperannuation: optionalMoneySchema,
    lumpSumPayments: optionalMoneySchema,
    annuities: optionalMoneySchema,
    scholarships: optionalMoneySchema,
    respEducationalPayments: optionalMoneySchema,
    incomeTaxDeducted: optionalMoneySchema,
  })
  .refine(
    data =>
      data.feesForServices > 0 ||
      data.selfEmployedCommissions > 0 ||
      data.pensionOrSuperannuation > 0 ||
      data.lumpSumPayments > 0 ||
      data.annuities > 0 ||
      data.scholarships > 0 ||
      data.respEducationalPayments > 0,
    {
      message: 'Enter at least one T4A income amount greater than 0',
      path: ['feesForServices'],
    }
  );

export type T4ASlipFormInput = z.infer<typeof t4aSlipFormSchema>;

export const t2202SlipFormSchema = z.object({
  issuerName: issuerNameSchema('Institution name'),
  taxYear: taxYearSchema,
  slipDate: z.coerce.date(),
  tuitionEligibleFees: z.number().positive('Eligible tuition fees must be greater than 0'),
  fullTimeMonths: optionalMonthsSchema,
  partTimeMonths: optionalMonthsSchema,
});

export type T2202SlipFormInput = z.infer<typeof t2202SlipFormSchema>;

export const rrspSlipFormSchema = z
  .object({
    issuerName: issuerNameSchema('Financial institution / issuer'),
    taxYear: taxYearSchema,
    slipDate: z.coerce.date(),
    marchToDecContributions: optionalMoneySchema,
    first60DaysContributions: optionalMoneySchema,
  })
  .refine(data => data.marchToDecContributions > 0 || data.first60DaysContributions > 0, {
    message: 'Enter at least one RRSP contribution amount greater than 0',
    path: ['marchToDecContributions'],
  });

export type RrspSlipFormInput = z.infer<typeof rrspSlipFormSchema>;

export const t4fhsaSlipFormSchema = z
  .object({
    issuerName: issuerNameSchema('Financial institution / issuer'),
    taxYear: taxYearSchema,
    slipDate: z.coerce.date(),
    fhsaContributions: optionalMoneySchema,
    qualifyingWithdrawals: optionalMoneySchema,
    taxableWithdrawals: optionalMoneySchema,
    incomeTaxDeducted: optionalMoneySchema,
  })
  .refine(data => data.fhsaContributions > 0 || data.taxableWithdrawals > 0, {
    message: 'Enter an FHSA contribution (Box 18) or taxable withdrawal (Box 22) greater than 0',
    path: ['fhsaContributions'],
  });

export type T4fhsaSlipFormInput = z.infer<typeof t4fhsaSlipFormSchema>;
