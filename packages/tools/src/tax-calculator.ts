import { SupportedTaxYear, taxYearSchema } from '@hq/validation-schema';
import { tool } from 'ai';
import z from 'zod';
import {
  getProvinceConfig,
  DEFAULT_PROVINCE,
  FEDERAL_TAX_BRACKETS,
  FEDERAL_BPA,
  type TaxBracket,
} from './province-config';
// All bracket data lives in province-config.ts — see FEDERAL_TAX_BRACKETS and each ProvinceConfig.

const OntarioTaxSchema = z.object({
  income: z.number().min(0).describe('Total annual gross income in CAD.'),
  invoiceAmount: z
    .number()
    .optional()
    .describe('An optional business invoice amount to calculate sales tax for in CAD.'),
  province: z
    .string()
    .optional()
    .describe('Canadian province for which to calculate tax. Defaults to Ontario.'),
  taxYear: taxYearSchema.optional().describe('Tax year for which to calculate. Defaults to 2026.'),
});

export type OntarioTaxSchemaType = z.infer<typeof OntarioTaxSchema>;
export type OntarioTaxResult = {
  currency: 'CAD';
  incomeTax: number;
  netIncome: number;
  hst: number;
  effectiveRate: string;
  disclaimer: string;
};

export const calculateOntarioIncomeTax = async ({
  income,
  invoiceAmount,
  province = DEFAULT_PROVINCE,
  taxYear = 2026,
}: OntarioTaxSchemaType): Promise<OntarioTaxResult> => {
  const provinceConfig = getProvinceConfig(province);

  // Combine federal + provincial taxes from their separate sources of truth
  const federalTax = calculateCanadaFederalTax(income, taxYear);
  const provincialTax = calculateProvincialTax(income, province, taxYear);
  const totalIncomeTax = federalTax + provincialTax;

  // Sales tax on invoice amount if provided
  const salesTax = invoiceAmount ? invoiceAmount * provinceConfig.salesTaxRate : 0;

  return {
    currency: 'CAD',
    incomeTax: Number(totalIncomeTax.toFixed(2)),
    netIncome: Number((income - totalIncomeTax).toFixed(2)),
    hst: Number(salesTax.toFixed(2)),
    effectiveRate: `${((totalIncomeTax / income) * 100).toFixed(2)}%`,
    disclaimer: `Based on simplified ${taxYear} ${provinceConfig.name}/Federal combined estimates.`,
  };
};

export const calculateOntarioTaxTool = tool({
  description:
    'Calculates provincial sales tax and progressive personal income tax for a given year. ' +
    'Supports any Canadian province — defaults to Ontario when province is not specified.',
  inputSchema: OntarioTaxSchema,
  execute: calculateOntarioIncomeTax,
});

const applyBrackets = (income: number, brackets: { threshold: number; rate: number }[]): number => {
  let tax = 0;
  let remainingIncome = income;

  for (const bracket of brackets) {
    if (remainingIncome > bracket.threshold) {
      const taxableAtThisRate = remainingIncome - bracket.threshold;
      tax += taxableAtThisRate * bracket.rate;
      remainingIncome = bracket.threshold;
    }
  }
  return tax;
};

export interface TaxBracketSlice {
  min: number;
  max: number | null;
  rate: number;
  taxableAmount: number;
  tax: number;
}

export const calculateTaxBracketBreakdown = (
  income: number,
  brackets: TaxBracket[]
): TaxBracketSlice[] => {
  const safeIncome = Math.max(0, income);
  const ascending = [...brackets].sort((a, b) => a.threshold - b.threshold);
  const slices: TaxBracketSlice[] = [];

  for (let i = 0; i < ascending.length; i += 1) {
    const current = ascending[i];
    const next = ascending[i + 1];
    const min = current.threshold;
    const max = next ? next.threshold : null;

    if (safeIncome <= min && i > 0) {
      break;
    }

    const upperBound = max === null ? safeIncome : Math.min(safeIncome, max);
    const taxableAmount = Math.max(0, upperBound - min);
    const tax = taxableAmount * current.rate;

    if (taxableAmount > 0 || (safeIncome === 0 && i === 0)) {
      slices.push({
        min,
        max,
        rate: current.rate,
        taxableAmount: Number(taxableAmount.toFixed(2)),
        tax: Number(tax.toFixed(2)),
      });
    }
  }

  return slices;
};

export const calculateFederalTaxBreakdown = (
  income: number,
  taxYear: SupportedTaxYear = 2026
): TaxBracketSlice[] => {
  return calculateTaxBracketBreakdown(income, FEDERAL_TAX_BRACKETS[taxYear]);
};

export const calculateProvincialTaxBreakdown = (
  income: number,
  province: string = DEFAULT_PROVINCE,
  taxYear: SupportedTaxYear = 2026
): TaxBracketSlice[] => {
  return calculateTaxBracketBreakdown(
    income,
    getProvinceConfig(province).provincialBrackets[taxYear]
  );
};

export const getMarginalTaxRates = (
  income: number,
  province: string = DEFAULT_PROVINCE,
  taxYear: SupportedTaxYear = 2026
): { federalRate: number; provincialRate: number; combinedRate: number } => {
  const fedSlices = calculateFederalTaxBreakdown(income, taxYear);
  const provSlices = calculateProvincialTaxBreakdown(income, province, taxYear);
  const federalRate = fedSlices[fedSlices.length - 1]?.rate ?? 0;
  const provincialRate = provSlices[provSlices.length - 1]?.rate ?? 0;

  return {
    federalRate,
    provincialRate,
    combinedRate: Number((federalRate + provincialRate).toFixed(4)),
  };
};

export const calculateCanadaFederalTax = (
  income: number,
  taxYear: SupportedTaxYear = 2026
): number => {
  return applyBrackets(income, FEDERAL_TAX_BRACKETS[taxYear]);
};

/** Calculate provincial income tax. Defaults to Ontario when no province is supplied. */
export const calculateProvincialTax = (
  income: number,
  province: string = DEFAULT_PROVINCE,
  taxYear: SupportedTaxYear = 2026
): number => {
  return applyBrackets(income, getProvinceConfig(province).provincialBrackets[taxYear]);
};

/** @deprecated Use calculateProvincialTax instead */
export const calculateOntarioTax = (income: number, taxYear: SupportedTaxYear = 2026): number =>
  calculateProvincialTax(income, 'Ontario', taxYear);

/** Calculate the combined federal + provincial Basic Personal Amount (BPA) tax credit.
 * Federal BPA data is sourced from FEDERAL_BPA in province-config.ts.
 */
export const calculateBasicPersonalAmountCredit = (
  taxYear: SupportedTaxYear = 2026,
  province: string = DEFAULT_PROVINCE
): number => {
  const federal = FEDERAL_BPA[taxYear];
  const provincial = getProvinceConfig(province).basicPersonalAmount[taxYear];
  return federal.amount * federal.rate + provincial.amount * provincial.lowestRate;
};

export interface PayrollContributionsTaxImpact {
  cppBaseCredit: number;
  cppEnhancedDeduction: number;
  cpp2Deduction: number;
  eiCredit: number;
  totalPayrollDeductions: number;
  totalPayrollCredits: number;
}

/**
 * Calculate CRA tax deductions and non-refundable credits for CPP (Box 16),
 * CPP2 (Box 16A), and EI (Box 18) contributions:
 * - CPP (Box 16): 4.95/5.95 is Base CPP (non-refundable credit at lowest federal + provincial rates);
 *   1.00/5.95 is Enhanced CPP (Line 22215 deduction).
 * - CPP2 (Box 16A): 100% deduction on Line 22215.
 * - EI (Box 18): 100% non-refundable credit at lowest federal + provincial rates.
 */
export const calculatePayrollContributionsTaxImpact = ({
  cppContributions = 0,
  cpp2Contributions = 0,
  eiPremiums = 0,
  taxYear = 2026,
  province = DEFAULT_PROVINCE,
}: {
  cppContributions?: number;
  cpp2Contributions?: number;
  eiPremiums?: number;
  taxYear?: SupportedTaxYear;
  province?: string;
}): PayrollContributionsTaxImpact => {
  const federalRate = FEDERAL_BPA[taxYear].rate;
  const provincialRate = getProvinceConfig(province).basicPersonalAmount[taxYear].lowestRate;
  const combinedLowestRate = federalRate + provincialRate;

  const cppBasePortion = cppContributions * (4.95 / 5.95);
  const cppEnhancedDeduction = cppContributions * (1.0 / 5.95);
  const cpp2Deduction = cpp2Contributions;

  const cppBaseCredit = cppBasePortion * combinedLowestRate;
  const eiCredit = eiPremiums * combinedLowestRate;

  return {
    cppBaseCredit: Number(cppBaseCredit.toFixed(2)),
    cppEnhancedDeduction: Number(cppEnhancedDeduction.toFixed(2)),
    cpp2Deduction: Number(cpp2Deduction.toFixed(2)),
    eiCredit: Number(eiCredit.toFixed(2)),
    totalPayrollDeductions: Number((cppEnhancedDeduction + cpp2Deduction).toFixed(2)),
    totalPayrollCredits: Number((cppBaseCredit + eiCredit).toFixed(2)),
  };
};
