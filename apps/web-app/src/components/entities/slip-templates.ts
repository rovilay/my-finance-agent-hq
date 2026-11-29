import { FinancialType, TaxSlipType } from '@/lib/graphql';
import { TAX_GLOSSARY } from '@/lib/tax-glossary';
import {
  t4SlipFormSchema,
  t5SlipFormSchema,
  t4aSlipFormSchema,
  t2202SlipFormSchema,
} from '@hq/validation-schema';
import { format } from 'date-fns';
import type { ZodTypeAny } from 'zod';

export type SupportedSlipTemplateId = 'T4' | 'T5' | 'T4A' | 'T2202';

export interface SlipFieldTooltip {
  term: string;
  description: string;
  example?: string;
  link?: string;
}

export interface SlipEntryMapping {
  label: string;
  type: FinancialType;
  category: string;
}

export interface SlipFieldConfig {
  key: string;
  label: string;
  extractionKey: string;
  inputType: 'money' | 'integer';
  required?: boolean;
  placeholder?: string;
  helperText?: string;
  tooltip?: SlipFieldTooltip;
  entryMapping?: SlipEntryMapping;
}

export interface SlipSectionConfig {
  title: string;
  description?: string;
  fields: SlipFieldConfig[];
}

export interface SlipTemplateConfig {
  id: SupportedSlipTemplateId;
  gqlType: TaxSlipType;
  title: string;
  shortLabel: string;
  description: string;
  issuerLabel: string;
  issuerPlaceholder: string;
  issuerExtractionKey: string;
  /** Schema field name for the issuer (T4 uses `employerName`, others use `issuerName`). */
  issuerSchemaKey: 'employerName' | 'issuerName';
  /** Legacy draft key to check for backward compatibility (T4 only). */
  legacyDraftKeyPrefix?: string;
  schema: ZodTypeAny;
  sections: SlipSectionConfig[];
}

export type SlipFormState = Record<string, string>;

export interface GeneratedSlipEntryPreview {
  label: string;
  type: FinancialType;
  category: string;
  amount: number;
}

export const SLIP_TEMPLATES: Record<SupportedSlipTemplateId, SlipTemplateConfig> = {
  T4: {
    id: 'T4',
    gqlType: TaxSlipType.T4,
    title: 'T4 Statement of Remuneration Paid',
    shortLabel: 'T4',
    description: 'Employment income, income tax deducted, CPP/CPP2, EI, and payroll deductions.',
    issuerLabel: 'Employer name',
    issuerPlaceholder: 'e.g. Acme Inc.',
    issuerExtractionKey: 'employerName',
    issuerSchemaKey: 'employerName',
    legacyDraftKeyPrefix: 't4-slip-draft',
    schema: t4SlipFormSchema,
    sections: [
      {
        title: 'Income',
        fields: [
          {
            key: 'employmentIncome',
            label: 'Employment income (Box 14)',
            extractionKey: 'employmentIncome',
            inputType: 'money',
            required: true,
            placeholder: '0.00',
            entryMapping: {
              label: 'Employment Income (T4 Box 14)',
              type: FinancialType.Income,
              category: 'Employment Income',
            },
          },
        ],
      },
      {
        title: 'Withholdings & Contributions',
        fields: [
          {
            key: 'incomeTaxDeducted',
            label: 'Income tax deducted (Box 22)',
            extractionKey: 'incomeTaxDeducted',
            inputType: 'money',
            placeholder: '0.00',
            entryMapping: {
              label: 'Income Tax Deducted (T4 Box 22)',
              type: FinancialType.TaxPaid,
              category: 'Federal Tax Withheld',
            },
          },
          {
            key: 'cppContributions',
            label: 'CPP contributions (Box 16)',
            extractionKey: 'cppContributions',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: TAX_GLOSSARY.cpp,
            entryMapping: {
              label: 'CPP Contributions (T4 Box 16)',
              type: FinancialType.TaxPaid,
              category: 'CPP Contributions',
            },
          },
          {
            key: 'cpp2Contributions',
            label: 'CPP2 contributions (Box 16A)',
            extractionKey: 'cpp2Contributions',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: TAX_GLOSSARY.cpp2,
            entryMapping: {
              label: 'CPP2 Contributions (T4 Box 16A)',
              type: FinancialType.TaxPaid,
              category: 'CPP2 Contributions',
            },
          },
          {
            key: 'eiPremiums',
            label: 'EI premiums (Box 18)',
            extractionKey: 'eiPremiums',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: TAX_GLOSSARY.ei,
            entryMapping: {
              label: 'EI Premiums (T4 Box 18)',
              type: FinancialType.TaxPaid,
              category: 'EI Premiums',
            },
          },
        ],
      },
      {
        title: 'Deductions',
        fields: [
          {
            key: 'rppContributions',
            label: 'RPP contributions (Box 20)',
            extractionKey: 'rppContributions',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'RPP Contributions (T4 Box 20)',
              description:
                'Money you contributed to an employer-sponsored Registered Pension Plan (RPP). Like RRSP contributions, this directly reduces your taxable income.',
              example:
                'If Box 20 shows $2,500, copy $2,500 here. Leave blank or 0 if your employer does not have a pension plan.',
            },
            entryMapping: {
              label: 'RPP Contributions (T4 Box 20)',
              type: FinancialType.Deduction,
              category: 'RPP Contributions',
            },
          },
          {
            key: 'unionDues',
            label: 'Union dues (Box 44)',
            extractionKey: 'unionDues',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'Union Dues (T4 Box 44)',
              description:
                'Annual union or professional association dues deducted from your paycheques. These are tax-deductible and lower your taxable income.',
              example: 'If Box 44 shows $650, enter 650. Leave blank if you are not in a union.',
            },
            entryMapping: {
              label: 'Union Dues (T4 Box 44)',
              type: FinancialType.Deduction,
              category: 'Union Dues',
            },
          },
        ],
      },
    ],
  },

  T5: {
    id: 'T5',
    gqlType: TaxSlipType.T5,
    title: 'T5 Statement of Investment Income',
    shortLabel: 'T5',
    description: 'Bank interest, Canadian dividends, dividend tax credits, and foreign income.',
    issuerLabel: 'Payer / Financial institution',
    issuerPlaceholder: 'e.g. RBC Royal Bank, Wealthsimple',
    issuerExtractionKey: 'payerName',
    issuerSchemaKey: 'issuerName',
    schema: t5SlipFormSchema,
    sections: [
      {
        title: 'Investment Income',
        description: 'Enter at least one income amount from your T5 slip.',
        fields: [
          {
            key: 'interestFromCanadianSources',
            label: 'Interest from Canadian sources (Box 13)',
            extractionKey: 'interestFromCanadianSources',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'Canadian Interest Income (T5 Box 13)',
              description:
                'Interest earned from Canadian bank savings accounts, GICs, term deposits, or bonds. Banks usually issue a T5 when you earn $50 or more in interest.',
              example: 'If your high-interest savings account paid $240 in interest, enter 240.',
            },
            entryMapping: {
              label: 'Interest Income (T5 Box 13)',
              type: FinancialType.Income,
              category: 'Interest Income',
            },
          },
          {
            key: 'taxableEligibleDividends',
            label: 'Taxable eligible dividends (Box 25)',
            extractionKey: 'taxableEligibleDividends',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'Taxable Eligible Dividends (T5 Box 25)',
              description:
                'The taxable ("grossed-up") amount of dividends from large Canadian public companies. Enter Box 25 here — NOT Box 24 (actual amount) — because CRA taxes the grossed-up number and offsets it with the Box 26 credit.',
              example: 'If Box 24 is $100 and Box 25 is $138, enter 138 here and Box 26 below.',
            },
            entryMapping: {
              label: 'Eligible Dividends (T5 Box 25)',
              type: FinancialType.Income,
              category: 'Eligible Dividends',
            },
          },
          {
            key: 'taxableOtherDividends',
            label: 'Taxable other dividends (Box 11)',
            extractionKey: 'taxableOtherDividends',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'Taxable Other Dividends (T5 Box 11)',
              description:
                'The taxable ("grossed-up") amount of dividends from small Canadian private corporations. Enter Box 11 here (not Box 10), along with the matching Box 12 credit below.',
              example: 'If Box 10 is $100 and Box 11 is $115, enter 115 here.',
            },
            entryMapping: {
              label: 'Other Dividends (T5 Box 11)',
              type: FinancialType.Income,
              category: 'Other Dividends',
            },
          },
          {
            key: 'foreignIncome',
            label: 'Foreign income (Box 15)',
            extractionKey: 'foreignIncome',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'Foreign Investment Income (T5 Box 15)',
              description:
                'Dividends or interest earned from investments outside Canada (such as US stocks or ETFs) held in a non-registered account.',
              example: 'Enter the Canadian-dollar amount shown in Box 15 of your T5.',
            },
            entryMapping: {
              label: 'Foreign Income (T5 Box 15)',
              type: FinancialType.Income,
              category: 'Foreign Income',
            },
          },
          {
            key: 'otherIncome',
            label: 'Other Canadian income (Box 14)',
            extractionKey: 'otherIncome',
            inputType: 'money',
            placeholder: '0.00',
            entryMapping: {
              label: 'Other Investment Income (T5 Box 14)',
              type: FinancialType.Income,
              category: 'Other Investment Income',
            },
          },
        ],
      },
      {
        title: 'Tax Credits & Foreign Tax Paid',
        fields: [
          {
            key: 'dividendTaxCreditEligible',
            label: 'Dividend tax credit — eligible (Box 26)',
            extractionKey: 'dividendTaxCreditEligible',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'Federal Dividend Tax Credit (T5 Box 26)',
              description:
                'A tax credit that reduces your tax on eligible Canadian dividends so corporate profits are not taxed twice. Always enter Box 26 if you filled in Box 25.',
            },
            entryMapping: {
              label: 'Eligible Dividend Tax Credit (T5 Box 26)',
              type: FinancialType.Credit,
              category: 'Dividend Tax Credit',
            },
          },
          {
            key: 'dividendTaxCreditOther',
            label: 'Dividend tax credit — other (Box 12)',
            extractionKey: 'dividendTaxCreditOther',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'Dividend Tax Credit — Other (T5 Box 12)',
              description:
                'A tax credit that offsets tax on non-eligible ("other") Canadian dividends. Enter Box 12 if you filled in Box 11.',
            },
            entryMapping: {
              label: 'Other Dividend Tax Credit (T5 Box 12)',
              type: FinancialType.Credit,
              category: 'Dividend Tax Credit',
            },
          },
          {
            key: 'foreignTaxPaid',
            label: 'Foreign tax paid (Box 16)',
            extractionKey: 'foreignTaxPaid',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'Foreign Tax Paid (T5 Box 16)',
              description:
                'Tax already withheld by a foreign government (e.g. the 15% US withholding tax on US dividends). This helps prevent you from paying tax twice on the same income.',
            },
            entryMapping: {
              label: 'Foreign Tax Paid (T5 Box 16)',
              type: FinancialType.TaxPaid,
              category: 'Foreign Tax Paid',
            },
          },
        ],
      },
    ],
  },

  T4A: {
    id: 'T4A',
    gqlType: TaxSlipType.T4A,
    title: 'T4A Statement of Pension, Retirement, Annuity, and Other Income',
    shortLabel: 'T4A',
    description:
      'Freelance/contractor fees (Box 048), scholarships, pensions, annuities, and RESP payments.',
    issuerLabel: 'Payer name',
    issuerPlaceholder: 'e.g. Client Corp, University of Toronto',
    issuerExtractionKey: 'payerName',
    issuerSchemaKey: 'issuerName',
    schema: t4aSlipFormSchema,
    sections: [
      {
        title: 'Income',
        description: 'Enter at least one income amount from your T4A slip.',
        fields: [
          {
            key: 'feesForServices',
            label: 'Fees for services (Box 048)',
            extractionKey: 'feesForServices',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'Fees for Services (T4A Box 048)',
              description:
                'Money a company paid you as a freelancer, independent contractor, gig worker, or consultant (not as a regular salaried employee). Usually no tax was deducted from this amount.',
              example:
                'If you did contract design or delivery work and Box 048 shows $8,500, enter 8500 here. Leave blank if Box 048 is empty on your slip.',
            },
            entryMapping: {
              label: 'Fees for Services (T4A Box 048)',
              type: FinancialType.Income,
              category: 'Self-Employment Income',
            },
          },
          {
            key: 'selfEmployedCommissions',
            label: 'Self-employed commissions (Box 020)',
            extractionKey: 'selfEmployedCommissions',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'Self-Employed Commissions (T4A Box 020)',
              description:
                'Sales, real estate, insurance, or referral commissions you earned while working for yourself rather than as a salaried employee.',
              example: 'Enter the exact amount shown in Box 020. Leave blank if not on your slip.',
            },
            entryMapping: {
              label: 'Self-Employed Commissions (T4A Box 020)',
              type: FinancialType.Income,
              category: 'Self-Employment Commissions',
            },
          },
          {
            key: 'pensionOrSuperannuation',
            label: 'Pension or superannuation (Box 016)',
            extractionKey: 'pensionOrSuperannuation',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'Pension or Superannuation (T4A Box 016)',
              description:
                'Regular retirement pension payments you received during the year from a former employer or private pension plan.',
              example:
                'Copy the amount from Box 016 if you are receiving a workplace pension. Leave blank if you are not retired.',
            },
            entryMapping: {
              label: 'Pension Income (T4A Box 016)',
              type: FinancialType.Income,
              category: 'Pension Income',
            },
          },
          {
            key: 'lumpSumPayments',
            label: 'Lump-sum payments (Box 018)',
            extractionKey: 'lumpSumPayments',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'Lump-Sum Payments (T4A Box 018)',
              description:
                'A one-time cash payout from a pension plan, deferred profit-sharing plan, or retirement allowance (for example, when leaving a job and cashing out a pension).',
              example: 'Copy the amount in Box 018 if present; otherwise leave blank.',
            },
            entryMapping: {
              label: 'Lump-Sum Payments (T4A Box 018)',
              type: FinancialType.Income,
              category: 'Lump-Sum Income',
            },
          },
          {
            key: 'annuities',
            label: 'Annuities (Box 024)',
            extractionKey: 'annuities',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'Annuities (T4A Box 024)',
              description:
                'Scheduled income payments from an annuity contract (a financial product that pays you a fixed stream of money over time).',
              example: 'Copy the amount in Box 024 if present; otherwise leave blank.',
            },
            entryMapping: {
              label: 'Annuity Income (T4A Box 024)',
              type: FinancialType.Income,
              category: 'Annuity Income',
            },
          },
          {
            key: 'scholarships',
            label: 'Scholarships / bursaries / grants (Box 105)',
            extractionKey: 'scholarships',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'Scholarships, Bursaries & Grants (T4A Box 105)',
              description:
                'Money received from a school, government, or organization as a scholarship, fellowship, bursary, or research grant. (Note: many full-time student scholarships are tax-exempt when filing with CRA.)',
              example:
                'If your university sent a T4A with $3,000 in Box 105, enter 3000 here. Leave blank if empty.',
            },
            entryMapping: {
              label: 'Scholarships & Bursaries (T4A Box 105)',
              type: FinancialType.Income,
              category: 'Scholarships & Bursaries',
            },
          },
          {
            key: 'respEducationalPayments',
            label: 'RESP educational payments (Box 042)',
            extractionKey: 'respEducationalPayments',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'RESP Educational Assistance Payments (T4A Box 042)',
              description:
                'Government grants and investment growth withdrawn from a Registered Education Savings Plan (RESP) to pay for a student’s post-secondary education. This is reported as the student’s income.',
              example:
                'Copy Box 042 from the T4A issued by the RESP provider; otherwise leave blank.',
            },
            entryMapping: {
              label: 'RESP Educational Payments (T4A Box 042)',
              type: FinancialType.Income,
              category: 'RESP Educational Payments',
            },
          },
        ],
      },
      {
        title: 'Tax Withheld',
        fields: [
          {
            key: 'incomeTaxDeducted',
            label: 'Income tax deducted (Box 022)',
            extractionKey: 'incomeTaxDeducted',
            inputType: 'money',
            placeholder: '0.00',
            tooltip: {
              term: 'Income Tax Deducted (T4A Box 022)',
              description:
                'Income tax the payer already withheld from your T4A payments and sent to the CRA on your behalf. This is subtracted from what you owe at tax time.',
              example:
                'If Box 022 shows $500, enter 500 here. For freelance work (Box 048), Box 022 is often $0 or blank.',
            },
            entryMapping: {
              label: 'Income Tax Deducted (T4A Box 022)',
              type: FinancialType.TaxPaid,
              category: 'Federal Tax Withheld',
            },
          },
        ],
      },
    ],
  },

  T2202: {
    id: 'T2202',
    gqlType: TaxSlipType.T2202,
    title: 'T2202 Tuition and Enrolment Certificate',
    shortLabel: 'T2202',
    description: 'Eligible post-secondary tuition fees paid for tuition tax credits.',
    issuerLabel: 'Educational institution name',
    issuerPlaceholder: 'e.g. University of Waterloo',
    issuerExtractionKey: 'institutionName',
    issuerSchemaKey: 'issuerName',
    schema: t2202SlipFormSchema,
    sections: [
      {
        title: 'Tuition & Enrolment',
        fields: [
          {
            key: 'tuitionEligibleFees',
            label: 'Eligible tuition fees paid (Box A)',
            extractionKey: 'tuitionEligibleFees',
            inputType: 'money',
            required: true,
            placeholder: '0.00',
            tooltip: {
              term: 'Eligible Tuition Fees (T2202 Box A)',
              description:
                'Total eligible tuition fees you paid to a Canadian college or university during the tax year. This earns a non-refundable federal tuition tax credit (15%), and unused credits can be carried forward to future years.',
              example:
                'Copy the total from Box A ("Total eligible tuition fees") at the bottom of your T2202.',
            },
            entryMapping: {
              label: 'Eligible Tuition Fees (T2202 Box A)',
              type: FinancialType.Credit,
              category: 'Tuition Credit',
            },
          },
          {
            key: 'fullTimeMonths',
            label: 'Full-time months (Box C)',
            extractionKey: 'fullTimeMonths',
            inputType: 'integer',
            placeholder: '0',
            helperText: 'Informational — used to track enrolment months (0–12).',
          },
          {
            key: 'partTimeMonths',
            label: 'Part-time months (Box B)',
            extractionKey: 'partTimeMonths',
            inputType: 'integer',
            placeholder: '0',
            helperText: 'Informational — used to track enrolment months (0–12).',
          },
        ],
      },
    ],
  },
};

export const SLIP_TEMPLATE_LIST: SlipTemplateConfig[] = [
  SLIP_TEMPLATES.T4,
  SLIP_TEMPLATES.T5,
  SLIP_TEMPLATES.T4A,
  SLIP_TEMPLATES.T2202,
];

export const toNumeric = (value?: string): number => {
  if (!value || !value.trim()) return 0;
  return Number(value);
};

export const parseMoneyInput = (value: string): string => {
  if (!value.trim()) return '';
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.abs(numeric).toString() : '';
};

export const parseIntegerInput = (value: string): string => {
  if (!value.trim()) return '';
  const numeric = Number.parseInt(value, 10);
  return Number.isFinite(numeric) ? Math.abs(numeric).toString() : '';
};

const toPrefillNumericString = (value: unknown, integerOnly = false): string => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return integerOnly ? Math.trunc(Math.abs(value)).toString() : Math.abs(value).toString();
  }
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return integerOnly ? Math.trunc(Math.abs(parsed)).toString() : Math.abs(parsed).toString();
    }
  }
  return '';
};

const toTaxYearString = (value: unknown): string => {
  if (typeof value === 'number' && Number.isFinite(value)) return value.toString();
  if (typeof value === 'string' && /^\d{4}$/.test(value.trim())) return value.trim();
  return '';
};

export const createDefaultSlipFormState = (template: SlipTemplateConfig): SlipFormState => {
  const state: SlipFormState = {
    issuerName: '',
    taxYear: new Date().getFullYear().toString(),
    slipDate: format(new Date(), 'yyyy-MM-dd'),
  };

  template.sections.forEach(section => {
    section.fields.forEach(field => {
      state[field.key] = '';
    });
  });

  return state;
};

export const getAllTemplateFields = (template: SlipTemplateConfig): SlipFieldConfig[] =>
  template.sections.flatMap(section => section.fields);

export const buildGeneratedEntriesPreview = (
  template: SlipTemplateConfig,
  formData: SlipFormState
): GeneratedSlipEntryPreview[] => {
  return getAllTemplateFields(template)
    .filter(field => Boolean(field.entryMapping))
    .map(field => ({
      label: field.entryMapping!.label,
      type: field.entryMapping!.type,
      category: field.entryMapping!.category,
      amount: toNumeric(formData[field.key]),
    }))
    .filter(item => Number.isFinite(item.amount) && item.amount > 0);
};

export const validateSlipForm = (
  template: SlipTemplateConfig,
  formData: SlipFormState
):
  | {
      success: true;
      data: { issuerName: string; taxYear: string; slipDate: Date };
    }
  | {
      success: false;
      errors: Record<string, string>;
    } => {
  const payload: Record<string, unknown> = {
    [template.issuerSchemaKey]: formData.issuerName ?? '',
    taxYear: formData.taxYear,
    slipDate: formData.slipDate,
  };

  getAllTemplateFields(template).forEach(field => {
    payload[field.key] = toNumeric(formData[field.key]);
  });

  const result = template.schema.safeParse(payload);
  if (!result.success) {
    const fieldErrors: Record<string, string> = {};
    result.error.errors.forEach(error => {
      const rawField = error.path[0]?.toString();
      if (!rawField) return;
      const mappedField = rawField === template.issuerSchemaKey ? 'issuerName' : rawField;
      fieldErrors[mappedField] = error.message;
    });
    return { success: false, errors: fieldErrors };
  }

  const parsed = result.data as Record<string, unknown>;
  return {
    success: true,
    data: {
      issuerName: String(parsed[template.issuerSchemaKey] ?? ''),
      taxYear: String(parsed.taxYear),
      slipDate: parsed.slipDate as Date,
    },
  };
};

export const extractSlipPrefillPatch = (
  template: SlipTemplateConfig,
  decryptedData: string
): { patch: Record<string, string>; updatedFields: Set<string> } => {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(decryptedData) as Record<string, unknown>;
  } catch {
    throw new Error('Could not parse extracted document data.');
  }

  const extractedDocumentType =
    typeof parsed.documentType === 'string' ? parsed.documentType.toUpperCase().trim() : undefined;

  if (extractedDocumentType && extractedDocumentType !== template.id) {
    const isOtherSupported = extractedDocumentType in SLIP_TEMPLATES;
    throw new Error(
      isOtherSupported
        ? `This document was identified as ${extractedDocumentType}, not ${template.id}. Switch the slip type above to ${extractedDocumentType} and upload again.`
        : `This document was identified as ${extractedDocumentType}, not ${template.id}. Please upload a ${template.id} slip.`
    );
  }

  const patch: Record<string, string> = {};
  const updatedFields = new Set<string>();

  const issuerRaw = parsed[template.issuerExtractionKey];
  if (typeof issuerRaw === 'string' && issuerRaw.trim().length > 0) {
    patch.issuerName = issuerRaw.trim();
    updatedFields.add('issuerName');
  }

  getAllTemplateFields(template).forEach(field => {
    const numericString = toPrefillNumericString(
      parsed[field.extractionKey],
      field.inputType === 'integer'
    );
    if (numericString) {
      patch[field.key] = numericString;
      updatedFields.add(field.key);
    }
  });

  const extractedTaxYear = toTaxYearString(parsed.taxYear);
  if (extractedTaxYear) {
    patch.taxYear = extractedTaxYear;
    updatedFields.add('taxYear');
  }

  return { patch, updatedFields };
};
