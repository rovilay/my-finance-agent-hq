'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  Input,
} from '@/components/ui';
import { BackButton } from '../BackButton';
import { AlertCircle, FileText, Loader2, Save, Sparkles, Upload } from 'lucide-react';
import {
  DocumentStatus,
  FinancialType,
  RetentionPolicy,
  TaxSlipType,
  useCreateFinancialSlipMutation,
  useGetDocumentLazyQuery,
  usePurgeDocumentAfterPrefillMutation,
} from '@/lib/graphql';
import { supportedTaxYears, t4SlipFormSchema } from '@hq/validation-schema';
import { format } from 'date-fns';
import { uploadDocumentToApi } from '@/lib/utils';

interface CreateSlipEntryPageProps {
  entityId: string;
  onBack: () => void;
}

interface T4FormState {
  employerName: string;
  taxYear: string;
  slipDate: string;
  employmentIncome: string;
  incomeTaxDeducted: string;
  cppContributions: string;
  cpp2Contributions: string;
  eiPremiums: string;
  rppContributions: string;
  unionDues: string;
}

type T4FormKey = keyof T4FormState;

const SLIP_TYPES = [
  { id: 'T4', label: 'T4 Statement of Remuneration Paid', enabled: true },
  { id: 'T5', label: 'T5 Statement of Investment Income', enabled: false },
  { id: 'T4A', label: 'T4A Statement of Pension, Retirement, Annuity', enabled: false },
  { id: 'T2202', label: 'T2202 Tuition and Enrolment Certificate', enabled: false },
] as const;

const defaultFormState = (): T4FormState => ({
  employerName: '',
  taxYear: new Date().getFullYear().toString(),
  slipDate: format(new Date(), 'yyyy-MM-dd'),
  employmentIncome: '',
  incomeTaxDeducted: '',
  cppContributions: '',
  cpp2Contributions: '',
  eiPremiums: '',
  rppContributions: '',
  unionDues: '',
});

const toNumeric = (value: string) => {
  if (!value.trim()) return 0;
  return Number(value);
};

const parseMoneyInput = (value: string) => {
  if (!value.trim()) return '';
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.abs(numeric).toString() : '';
};

const toPrefillString = (value: unknown): string => {
  if (typeof value === 'number') return value.toString();
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.abs(parsed).toString() : '';
  }
  return '';
};

const toTaxYearString = (value: unknown): string => {
  if (typeof value === 'number' && Number.isFinite(value)) return value.toString();
  if (typeof value === 'string' && /^\d{4}$/.test(value.trim())) return value.trim();
  return '';
};

const isLikelyNonT4FileName = (fileName: string) =>
  /(pay\s*slip|payslip|paystub|pay\s*stub|payroll)/i.test(fileName);

const getPrefillFailureMessage = (failureReason?: string | null) => {
  switch (failureReason) {
    case 'unsupported_type':
      return 'This file is not a supported tax slip for T4 prefill. Please upload a T4 slip.';
    case 'quality_too_poor':
      return 'This file is too blurry or low quality for extraction. Please upload a clearer T4 copy.';
    case 'incomplete_document':
      return 'This document appears incomplete. Please upload the complete T4 slip.';
    case 'values_unreadable':
      return 'We could not read T4 values reliably from this file. Please upload a clearer T4 or fill manually.';
    default:
      return 'We could not extract this file as a T4 slip. Please upload a T4 (annual slip), not a payslip.';
  }
};

const AI_PREFILLED_BADGE = (
  <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-700">
    <Sparkles className="w-3 h-3" />
    AI suggested
  </span>
);

export default function CreateSlipEntryPage({ entityId, onBack }: CreateSlipEntryPageProps) {
  const [selectedSlipType, setSelectedSlipType] = useState<'T4'>('T4');
  const [formData, setFormData] = useState<T4FormState>(defaultFormState);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPrefilling, setIsPrefilling] = useState(false);
  const [prefilledFileName, setPrefilledFileName] = useState<string | null>(null);
  const [prefilledFields, setPrefilledFields] = useState<Set<T4FormKey>>(new Set());

  const draftStorageKey = `t4-slip-draft:${entityId}`;
  const prefillPollLimit = 40;
  const prefillPollIntervalMs = 1500;

  const [createFinancialSlip] = useCreateFinancialSlipMutation({
    refetchQueries: ['GetLedger', 'GetTaxProjection'],
    onError: error => {
      setErrors({ form: error.message || 'Failed to create entries from this T4.' });
    },
  });

  const [fetchDocumentById] = useGetDocumentLazyQuery();
  const [purgeDocumentAfterPrefill] = usePurgeDocumentAfterPrefillMutation();

  useEffect(() => {
    const savedDraft = localStorage.getItem(draftStorageKey);
    if (!savedDraft) return;

    try {
      const parsed = JSON.parse(savedDraft) as Partial<T4FormState>;
      setFormData(prev => ({ ...prev, ...parsed }));
      setStatusMessage('Loaded your saved T4 draft.');
    } catch {
      localStorage.removeItem(draftStorageKey);
      setStatusMessage('Saved draft was corrupted and has been cleared.');
    }
  }, [draftStorageKey]);

  const generatedEntriesPreview = useMemo(() => {
    const rows = [
      {
        label: 'Employment Income (T4 Box 14)',
        type: FinancialType.Income,
        category: 'Employment Income',
        amount: toNumeric(formData.employmentIncome),
      },
      {
        label: 'Income Tax Deducted (T4 Box 22)',
        type: FinancialType.TaxPaid,
        category: 'Federal Tax Withheld',
        amount: toNumeric(formData.incomeTaxDeducted),
      },
      {
        label: 'CPP Contributions (T4 Box 16)',
        type: FinancialType.TaxPaid,
        category: 'CPP Contributions',
        amount: toNumeric(formData.cppContributions),
      },
      {
        label: 'CPP2 Contributions (T4 Box 16A)',
        type: FinancialType.TaxPaid,
        category: 'CPP2 Contributions',
        amount: toNumeric(formData.cpp2Contributions),
      },
      {
        label: 'EI Premiums (T4 Box 18)',
        type: FinancialType.TaxPaid,
        category: 'EI Premiums',
        amount: toNumeric(formData.eiPremiums),
      },
      {
        label: 'RPP Contributions (T4 Box 20)',
        type: FinancialType.Deduction,
        category: 'RPP Contributions',
        amount: toNumeric(formData.rppContributions),
      },
      {
        label: 'Union Dues (T4 Box 44)',
        type: FinancialType.Deduction,
        category: 'Union Dues',
        amount: toNumeric(formData.unionDues),
      },
    ];

    return rows.filter(item => Number.isFinite(item.amount) && item.amount > 0);
  }, [formData]);

  const applyDocumentPrefill = (decryptedData: string) => {
    let parsed: Record<string, unknown>;

    try {
      parsed = JSON.parse(decryptedData) as Record<string, unknown>;
    } catch {
      throw new Error('Could not parse extracted document data.');
    }

    const extractedDocumentType =
      typeof parsed.documentType === 'string'
        ? parsed.documentType.toUpperCase().trim()
        : undefined;
    if (extractedDocumentType && extractedDocumentType !== 'T4') {
      throw new Error(
        `This document was identified as ${extractedDocumentType}, not T4. Please upload a T4 slip.`
      );
    }

    const updatedFields = new Set<T4FormKey>();

    setFormData(prev => {
      const next = { ...prev };

      const fieldMap: Array<[T4FormKey, string]> = [
        ['employerName', 'employerName'],
        ['employmentIncome', 'employmentIncome'],
        ['incomeTaxDeducted', 'incomeTaxDeducted'],
        ['cppContributions', 'cppContributions'],
        ['cpp2Contributions', 'cpp2Contributions'],
        ['eiPremiums', 'eiPremiums'],
        ['rppContributions', 'rppContributions'],
        ['unionDues', 'unionDues'],
      ];

      fieldMap.forEach(([field, sourceKey]) => {
        const value = parsed[sourceKey];
        if (field === 'employerName') {
          if (typeof value === 'string' && value.trim().length > 0) {
            next[field] = value.trim();
            updatedFields.add(field);
          }
          return;
        }

        const numericString = toPrefillString(value);
        if (numericString) {
          next[field] = numericString;
          updatedFields.add(field);
        }
      });

      const extractedTaxYear = toTaxYearString(parsed.taxYear);
      if (extractedTaxYear) {
        next.taxYear = extractedTaxYear;
        updatedFields.add('taxYear');
      }

      return next;
    });

    setPrefilledFields(updatedFields);
    return updatedFields.size;
  };

  const waitForExtractedDocument = async (documentId: string, fileName: string) => {
    for (let attempt = 0; attempt < prefillPollLimit; attempt += 1) {
      const result = await fetchDocumentById({
        variables: { id: documentId },
        fetchPolicy: 'network-only',
      });

      const document = result.data?.document;
      if (!document) {
        throw new Error('Uploaded document could not be loaded for prefill.');
      }

      if (document.status === DocumentStatus.Failed) {
        throw new Error(getPrefillFailureMessage(document.failureReason));
      }

      if (
        (document.status === DocumentStatus.Processed ||
          document.status === DocumentStatus.Verified) &&
        document.decryptedData
      ) {
        return {
          fileName: document.fileName,
          decryptedData: document.decryptedData,
        };
      }

      await new Promise(resolve => setTimeout(resolve, prefillPollIntervalMs));
    }

    throw new Error(
      isLikelyNonT4FileName(fileName)
        ? 'This looks like a payslip/paystub, not a T4. Please upload a T4 annual tax slip.'
        : 'Extraction is still processing. Please wait a bit and try upload-to-prefill again.'
    );
  };

  const validateForm = () => {
    const result = t4SlipFormSchema.safeParse({
      employerName: formData.employerName,
      taxYear: formData.taxYear,
      slipDate: formData.slipDate,
      employmentIncome: toNumeric(formData.employmentIncome),
      incomeTaxDeducted: toNumeric(formData.incomeTaxDeducted),
      cppContributions: toNumeric(formData.cppContributions),
      cpp2Contributions: toNumeric(formData.cpp2Contributions),
      eiPremiums: toNumeric(formData.eiPremiums),
      rppContributions: toNumeric(formData.rppContributions),
      unionDues: toNumeric(formData.unionDues),
    });

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach(error => {
        const field = error.path[0]?.toString();
        if (field) {
          fieldErrors[field] = error.message;
        }
      });
      setErrors(fieldErrors);
      return null;
    }

    return result.data;
  };

  const handleSaveDraft = () => {
    localStorage.setItem(draftStorageKey, JSON.stringify(formData));
    setStatusMessage('Draft saved.');
    setErrors(prev => ({ ...prev, form: '' }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setStatusMessage(null);

    const validated = validateForm();
    if (!validated) {
      return;
    }

    if (generatedEntriesPreview.length === 0) {
      setErrors({ form: 'Add at least one non-zero amount to generate entries.' });
      return;
    }

    setIsSubmitting(true);

    try {
      await createFinancialSlip({
        variables: {
          input: {
            entityId,
            type: TaxSlipType.T4,
            employerName: validated.employerName,
            taxYear: String(validated.taxYear),
            slipDate: validated.slipDate.toISOString(),
            entries: generatedEntriesPreview.map(generatedEntry => ({
              amount: generatedEntry.amount,
              category: generatedEntry.category,
              type: generatedEntry.type,
              currency: 'CAD',
            })),
          },
        },
      });

      localStorage.removeItem(draftStorageKey);
      onBack();
    } catch {
      setErrors(prev => ({
        ...prev,
        form: prev.form || 'Failed to create one or more entries from this T4.',
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const cleanupPrefillDocument = async (documentId: string) => {
    try {
      await purgeDocumentAfterPrefill({
        variables: { documentId },
      });
    } catch {
      setStatusMessage(prev => prev ?? 'Uploaded prefill file could not be purged automatically.');
    }
  };

  const handlePrefillUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    setIsPrefilling(true);
    setErrors(prev => ({ ...prev, form: '' }));
    setStatusMessage(null);
    let uploadedDocumentId: string | null = null;

    try {
      if (isLikelyNonT4FileName(file.name)) {
        throw new Error(
          'This looks like a payslip/paystub, not a T4. Please upload a T4 annual tax slip.'
        );
      }

      const uploadedDocument = await uploadDocumentToApi({
        file,
        entityId,
        retentionPolicy: RetentionPolicy.VerifyAndPurge,
        extractData: true,
      });
      uploadedDocumentId = uploadedDocument.id;

      const extracted = await waitForExtractedDocument(uploadedDocument.id, file.name);
      const updatedCount = applyDocumentPrefill(extracted.decryptedData);
      setPrefilledFileName(extracted.fileName);

      if (updatedCount === 0) {
        throw new Error('No T4 fields could be prefilled from this document.');
      }

      setStatusMessage(`Prefilled ${updatedCount} field(s) from ${extracted.fileName}.`);
    } catch (error) {
      setErrors({
        form:
          error instanceof Error
            ? error.message
            : 'Failed to prefill from document. Please enter values manually.',
      });
      setPrefilledFields(new Set());
      setPrefilledFileName(null);
    } finally {
      if (uploadedDocumentId) {
        await cleanupPrefillDocument(uploadedDocumentId);
      }
      setIsPrefilling(false);
    }
  };

  const handleFieldUpdate =
    (field: T4FormKey, useMoneyParser = false) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const nextValue = useMoneyParser ? parseMoneyInput(event.target.value) : event.target.value;
      setFormData(prev => ({ ...prev, [field]: nextValue }));

      if (errors[field]) {
        setErrors(prev => ({ ...prev, [field]: '' }));
      }
      if (statusMessage) {
        setStatusMessage(null);
      }
    };

  const isFormLocked = isPrefilling;

  return (
    <div className="min-h-screen bg-neutral-50">
      <Container className="py-12">
        <div className="max-w-4xl mx-auto space-y-6">
          <BackButton onClick={onBack} text="Back to Entries" />

          <Card>
            <CardHeader>
              <CardTitle>Add from tax slip</CardTitle>
              <CardDescription>
                Start with a structured slip form. Upload-assisted prefill is available for T4.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SLIP_TYPES.map(slip => (
                  <button
                    key={slip.id}
                    type="button"
                    onClick={() => {
                      if (slip.enabled) {
                        setSelectedSlipType('T4');
                      }
                    }}
                    className={`rounded-lg border p-3 text-left transition-colors ${
                      selectedSlipType === slip.id
                        ? 'border-primary-400 bg-primary-50'
                        : 'border-neutral-200 bg-white'
                    } ${slip.enabled && !isFormLocked ? 'hover:border-primary-300' : 'opacity-60 cursor-not-allowed'}`}
                    disabled={!slip.enabled || isFormLocked}
                  >
                    <p className="font-medium text-neutral-900">{slip.id}</p>
                    <p className="text-xs text-neutral-600">{slip.label}</p>
                    {!slip.enabled && <p className="text-xs text-neutral-500 mt-1">Coming soon</p>}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <form onSubmit={handleSubmit} className="space-y-6">
            {errors.form && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {errors.form}
              </div>
            )}

            <Card>
              <CardHeader>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <CardTitle>T4 details</CardTitle>
                    <CardDescription>
                      Enter your T4 values to generate ledger entries.
                    </CardDescription>
                  </div>
                  <div className="flex flex-col items-start sm:items-end gap-1">
                    <label
                      htmlFor="t4-prefill-upload"
                      className={`inline-flex items-center justify-center rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium transition-colors ${
                        isPrefilling
                          ? 'text-neutral-400 cursor-not-allowed'
                          : 'text-neutral-700 hover:border-primary-400 hover:text-primary-700 cursor-pointer'
                      }`}
                    >
                      {isPrefilling ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Reading document...
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 mr-2" />
                          Upload T4 to prefill
                        </>
                      )}
                    </label>
                    <input
                      id="t4-prefill-upload"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handlePrefillUpload}
                      disabled={isPrefilling}
                      className="hidden"
                    />
                    {prefilledFileName && (
                      <p className="text-xs text-neutral-500">
                        Last prefill file: {prefilledFileName}
                      </p>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      Employer name
                      {prefilledFields.has('employerName') && AI_PREFILLED_BADGE}
                    </label>
                    <Input
                      value={formData.employerName}
                      onChange={handleFieldUpdate('employerName')}
                      placeholder="Example Corp Inc."
                      className={errors.employerName ? 'border-red-500' : ''}
                      disabled={isFormLocked}
                      required
                    />
                    {errors.employerName && (
                      <p className="mt-1 text-sm text-red-600">{errors.employerName}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      Tax year
                      {prefilledFields.has('taxYear') && AI_PREFILLED_BADGE}
                    </label>
                    <select
                      value={formData.taxYear}
                      onChange={handleFieldUpdate('taxYear')}
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                        errors.taxYear ? 'border-red-500' : 'border-neutral-300'
                      }`}
                      disabled={isFormLocked}
                      required
                    >
                      {supportedTaxYears.map(year => (
                        <option key={year} value={year}>
                          {year}
                        </option>
                      ))}
                    </select>
                    {errors.taxYear && (
                      <p className="mt-1 text-sm text-red-600">{errors.taxYear}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      Slip date
                    </label>
                    <Input
                      type="date"
                      value={formData.slipDate}
                      onChange={handleFieldUpdate('slipDate')}
                      className={errors.slipDate ? 'border-red-500' : ''}
                      disabled={isFormLocked}
                      required
                    />
                    {errors.slipDate && (
                      <p className="mt-1 text-sm text-red-600">{errors.slipDate}</p>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-neutral-800 mb-3">Income and taxes</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">
                        Employment income (Box 14)
                        {prefilledFields.has('employmentIncome') && AI_PREFILLED_BADGE}
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={formData.employmentIncome}
                        onChange={handleFieldUpdate('employmentIncome', true)}
                        placeholder="0.00"
                        className={errors.employmentIncome ? 'border-red-500' : ''}
                        disabled={isFormLocked}
                        required
                      />
                      {errors.employmentIncome && (
                        <p className="mt-1 text-sm text-red-600">{errors.employmentIncome}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">
                        Income tax deducted (Box 22)
                        {prefilledFields.has('incomeTaxDeducted') && AI_PREFILLED_BADGE}
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={formData.incomeTaxDeducted}
                        onChange={handleFieldUpdate('incomeTaxDeducted', true)}
                        placeholder="0.00"
                        disabled={isFormLocked}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">
                        CPP contributions (Box 16)
                        {prefilledFields.has('cppContributions') && AI_PREFILLED_BADGE}
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={formData.cppContributions}
                        onChange={handleFieldUpdate('cppContributions', true)}
                        placeholder="0.00"
                        disabled={isFormLocked}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">
                        CPP2 contributions (Box 16A)
                        {prefilledFields.has('cpp2Contributions') && AI_PREFILLED_BADGE}
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={formData.cpp2Contributions}
                        onChange={handleFieldUpdate('cpp2Contributions', true)}
                        placeholder="0.00"
                        disabled={isFormLocked}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">
                        EI premiums (Box 18)
                        {prefilledFields.has('eiPremiums') && AI_PREFILLED_BADGE}
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={formData.eiPremiums}
                        onChange={handleFieldUpdate('eiPremiums', true)}
                        placeholder="0.00"
                        disabled={isFormLocked}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">
                        RPP contributions (Box 20)
                        {prefilledFields.has('rppContributions') && AI_PREFILLED_BADGE}
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={formData.rppContributions}
                        onChange={handleFieldUpdate('rppContributions', true)}
                        placeholder="0.00"
                        disabled={isFormLocked}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">
                        Union dues (Box 44)
                        {prefilledFields.has('unionDues') && AI_PREFILLED_BADGE}
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={formData.unionDues}
                        onChange={handleFieldUpdate('unionDues', true)}
                        placeholder="0.00"
                        disabled={isFormLocked}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {statusMessage && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                {statusMessage}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleSaveDraft}
                disabled={isFormLocked}
              >
                <Save className="w-4 h-4 mr-2" />
                Save draft
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting || isFormLocked}
                className="sm:ml-auto"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating entries...
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4 mr-2" />
                    Submit and create entries
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </Container>
    </div>
  );
}
