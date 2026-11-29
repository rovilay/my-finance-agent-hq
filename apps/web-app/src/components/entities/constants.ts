import { DocumentStatus, FinancialType, FiscalEntityType } from '@/lib/graphql';
import clsx from 'clsx';
import {
  Building2,
  CheckCircle2,
  Eye,
  Home,
  Loader2,
  Trash2,
  TrendingDown,
  TrendingUp,
  User,
  XCircle,
} from 'lucide-react';

export const entityTypeIcons = {
  [FiscalEntityType.Individual]: User,
  [FiscalEntityType.Household]: Home,
  [FiscalEntityType.Business]: Building2,
};

export const entityTypeLabels = {
  [FiscalEntityType.Individual]: 'Individual',
  [FiscalEntityType.Household]: 'Household',
  [FiscalEntityType.Business]: 'Business',
};

export const entityTypeColors = {
  [FiscalEntityType.Individual]: 'bg-blue-100 text-blue-700',
  [FiscalEntityType.Household]: 'bg-green-100 text-green-700',
  [FiscalEntityType.Business]: 'bg-purple-100 text-purple-700',
};

export const entityTypes = [
  {
    type: FiscalEntityType.Individual,
    label: entityTypeLabels[FiscalEntityType.Individual],
    description: 'Personal tax filing',
    icon: entityTypeIcons[FiscalEntityType.Individual],
    color: clsx(entityTypeColors[FiscalEntityType.Individual], 'border-blue-300'),
    activeColor: 'bg-blue-600 text-white border-blue-600',
  },
  {
    type: FiscalEntityType.Household,
    label: entityTypeLabels[FiscalEntityType.Household],
    description: 'Joint filing with spouse/partner',
    icon: entityTypeIcons[FiscalEntityType.Household],
    color: clsx(entityTypeColors[FiscalEntityType.Household], 'border-green-300'),
    activeColor: 'bg-green-600 text-white border-green-600',
  },
  {
    type: FiscalEntityType.Business,
    label: entityTypeLabels[FiscalEntityType.Business],
    description: 'Corporation or sole proprietorship',
    icon: entityTypeIcons[FiscalEntityType.Business],
    color: clsx(entityTypeColors[FiscalEntityType.Business], 'border-purple-300'),
    activeColor: 'bg-purple-600 text-white border-purple-600',
  },
];

// Popular categories organized by entry type
export const CATEGORIES_BY_TYPE = {
  income: [
    'Employment Income',
    'Self-Employment Income',
    'Investment Income',
    'Rental Income',
    'Capital Gains',
    'Pension Income',
    'Business Income',
    'RRSP Withdrawals',
    'Foreign Income',
  ],
  deduction: [
    'RRSP Contributions',
    'FHSA Contributions',
    'Medical Expenses',
    'Charitable Donations',
    'Professional Fees',
    'Subcontractor / Contractor Fees',
    'Salaries & Wages Paid',
    'Business Expenses',
    'Union Dues',
    'Childcare Expenses',
    'Moving Expenses',
    'Student Loan Interest',
    'Investment Expenses',
    'Home Office Expenses',
  ],
  credit: [
    'Basic Personal Amount',
    'Spousal Amount',
    'Disability Credit',
    'Tuition Credit',
    'Medical Expenses Credit',
    'Charitable Donations Credit',
    'First-Time Home Buyer',
    'Canada Employment Credit',
    'Public Transit Credit',
    'Digital News Credit',
  ],
  tax_paid: [
    'Federal Tax Withheld',
    'Provincial Tax Withheld',
    'CPP Contributions',
    'CPP2 Contributions',
    'EI Premiums',
    'Installment Payments',
    'Foreign Tax Paid',
    'Quebec Tax Withheld',
    'Prior Year Balance',
    'Penalties Paid',
    'Interest Paid',
  ],
} as const;

export const TYPE_CONFIG = {
  [FinancialType.Income]: {
    label: 'Income',
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    icon: TrendingUp,
  },
  [FinancialType.Deduction]: {
    label: 'Deduction',
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    icon: TrendingDown,
  },
  [FinancialType.Credit]: {
    label: 'Credit',
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    icon: TrendingDown,
  },
  [FinancialType.TaxPaid]: {
    label: 'Tax Paid',
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
    icon: TrendingDown,
  },
};

export const STATUS_CONFIG = {
  [DocumentStatus.Uploaded]: {
    label: 'Reading your document',
    tabLabel: 'In Progress',
    icon: Loader2,
    iconClassName: 'animate-spin',
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    hint: "We're reading your document — check back in a moment.",
  },
  [DocumentStatus.Processed]: {
    label: 'Needs your review',
    tabLabel: 'Needs Review',
    icon: Eye,
    iconClassName: '',
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    hint: 'We found data in this document. Tap \u2018Review Extraction\u2019 to confirm.',
  },
  [DocumentStatus.Verified]: {
    label: '',
    tabLabel: 'Saved',
    icon: CheckCircle2,
    iconClassName: '',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    hint: 'Your entries have been added to your tax summary.',
  },
  [DocumentStatus.Purged]: {
    label: 'File removed for privacy',
    tabLabel: 'Archived',
    icon: Trash2,
    iconClassName: '',
    color: 'text-neutral-500',
    bgColor: 'bg-neutral-50',
    hint: 'Your file was deleted after review. The extracted data is still saved.',
  },
  [DocumentStatus.Failed]: {
    label: '',
    tabLabel: "Couldn't Read",
    icon: XCircle,
    iconClassName: '',
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    hint: "We couldn't read this file. Try uploading a clearer copy.",
  },
};

// ─── Failure Reasons ──────────────────────────────────────────────────────────

export type FailureReason =
  | 'unsupported_type'
  | 'quality_too_poor'
  | 'incomplete_document'
  | 'values_unreadable'
  | 'processing_error';

export const FAILURE_CONFIG: Record<
  FailureReason,
  { label: string; explanation: string; action: string }
> = {
  unsupported_type: {
    label: 'Unsupported document type',
    explanation: "This file format isn't supported. We accept PDF, JPG, and PNG files.",
    action: 'Try converting the document to PDF and uploading again.',
  },
  quality_too_poor: {
    label: 'Image or scan quality too poor',
    explanation: 'The image was too blurry or low-resolution for us to read.',
    action: 'Scan the document again at a higher resolution (300 dpi or above).',
  },
  incomplete_document: {
    label: 'Missing page or incomplete document',
    explanation: 'The document appears to be missing pages or is cut off.',
    action: 'Make sure all pages are included and try again.',
  },
  values_unreadable: {
    label: 'Values could not be read reliably',
    explanation:
      "We could read the document structure but couldn't extract the numbers with confidence.",
    action: 'Try a clearer copy, or add the values manually from the Financial Entries page.',
  },
  processing_error: {
    label: 'Processing error',
    explanation: 'Something went wrong while reading this document.',
    action: 'Please try uploading the document again.',
  },
};

/**
 * Infers a failure reason from available document metadata.
 * Once the backend exposes a `failureReason` field, pass it as the first argument
 * and this function will use it directly instead of inferring.
 */
export const getFailureReason = (
  backendReason: FailureReason | null | undefined,
  mimeType: string
): FailureReason => {
  if (backendReason && backendReason in FAILURE_CONFIG) return backendReason;
  const supported = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
  if (!supported.includes(mimeType)) return 'unsupported_type';
  return 'processing_error';
};

const UTC_SHORT_DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  month: 'short',
  day: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

const UTC_LONG_DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  month: 'long',
  day: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

export const formatUtcCalendarDate = (value: Date | string, style: 'short' | 'long' = 'short') => {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return style === 'long'
    ? UTC_LONG_DATE_FORMATTER.format(date)
    : UTC_SHORT_DATE_FORMATTER.format(date);
};
