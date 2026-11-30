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
import { TaxTooltip } from '@/components/ui/TaxTooltip';
import { AlertCircle, ChevronDown, FileText, Loader2, Save, Sparkles, Upload } from 'lucide-react';
import {
  DocumentStatus,
  RetentionPolicy,
  useCreateFinancialSlipMutation,
  useGetDocumentLazyQuery,
  usePurgeDocumentAfterPrefillMutation,
} from '@/lib/graphql';
import { supportedTaxYears } from '@hq/validation-schema';
import { uploadDocumentToApi } from '@/lib/utils';
import { TYPE_CONFIG } from './constants';
import {
  SLIP_TEMPLATES,
  SLIP_TEMPLATE_LIST,
  SupportedSlipTemplateId,
  SlipFormState,
  buildGeneratedEntriesPreview,
  createDefaultSlipFormState,
  extractSlipPrefillPatch,
  parseIntegerInput,
  parseMoneyInput,
  validateSlipForm,
} from './slip-templates';

interface CreateSlipEntryPageProps {
  entityId: string;
  onBack: () => void;
}

const isLikelyNonSlipFileName = (fileName: string) =>
  /(pay\s*slip|payslip|paystub|pay\s*stub|payroll)/i.test(fileName);

const getPrefillFailureMessage = (
  slipId: SupportedSlipTemplateId,
  failureReason?: string | null
) => {
  switch (failureReason) {
    case 'unsupported_type':
      return `This file is not a supported tax slip for ${slipId} prefill. Please upload a ${slipId} slip.`;
    case 'quality_too_poor':
      return `This file is too blurry or low quality for extraction. Please upload a clearer ${slipId} copy.`;
    case 'incomplete_document':
      return `This document appears incomplete. Please upload the complete ${slipId} slip.`;
    case 'values_unreadable':
      return `We could not read ${slipId} values reliably from this file. Please upload a clearer ${slipId} or fill manually.`;
    default:
      return `We could not extract this file as a ${slipId} slip. Please upload an annual ${slipId} tax slip.`;
  }
};

const AI_PREFILLED_BADGE = (
  <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-700">
    <Sparkles className="w-3 h-3" />
    AI suggested
  </span>
);

export default function CreateSlipEntryPage({ entityId, onBack }: CreateSlipEntryPageProps) {
  const [selectedSlipType, setSelectedSlipType] = useState<SupportedSlipTemplateId>('T4');
  const [isSlipPickerOpen, setIsSlipPickerOpen] = useState(true);
  const template = SLIP_TEMPLATES[selectedSlipType];

  const [formData, setFormData] = useState<SlipFormState>(() =>
    createDefaultSlipFormState(SLIP_TEMPLATES.T4)
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPrefilling, setIsPrefilling] = useState(false);
  const [prefilledFileName, setPrefilledFileName] = useState<string | null>(null);
  const [prefilledFields, setPrefilledFields] = useState<Set<string>>(new Set());

  const draftStorageKey = `slip-draft:${entityId}:${selectedSlipType}`;
  const legacyDraftKey = template.legacyDraftKeyPrefix
    ? `${template.legacyDraftKeyPrefix}:${entityId}`
    : null;
  const prefillPollLimit = 40;
  const prefillPollIntervalMs = 1500;

  const [createFinancialSlip] = useCreateFinancialSlipMutation({
    refetchQueries: ['GetLedger', 'GetTaxProjection'],
    onError: error => {
      setErrors({ form: error.message || `Failed to create entries from this ${template.id}.` });
    },
  });

  const [fetchDocumentById] = useGetDocumentLazyQuery();
  const [purgeDocumentAfterPrefill] = usePurgeDocumentAfterPrefillMutation();

  // Load saved draft whenever the selected slip type changes
  useEffect(() => {
    const baseState = createDefaultSlipFormState(template);
    const savedDraft =
      localStorage.getItem(draftStorageKey) ??
      (legacyDraftKey ? localStorage.getItem(legacyDraftKey) : null);

    setErrors({});
    setPrefilledFields(new Set());
    setPrefilledFileName(null);

    if (!savedDraft) {
      setFormData(baseState);
      setStatusMessage(null);
      return;
    }

    try {
      const parsed = JSON.parse(savedDraft) as Record<string, string>;
      // Migrate legacy T4 `employerName` key if loading an older saved draft
      if (parsed.employerName && !parsed.issuerName) {
        parsed.issuerName = parsed.employerName;
      }
      setFormData({ ...baseState, ...parsed });
      setStatusMessage(`Loaded your saved ${template.id} draft.`);
    } catch {
      localStorage.removeItem(draftStorageKey);
      if (legacyDraftKey) {
        localStorage.removeItem(legacyDraftKey);
      }
      setFormData(baseState);
      setStatusMessage('Saved draft was corrupted and has been cleared.');
    }
  }, [draftStorageKey, legacyDraftKey, template]);

  const generatedEntriesPreview = useMemo(
    () => buildGeneratedEntriesPreview(template, formData),
    [template, formData]
  );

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
        throw new Error(getPrefillFailureMessage(template.id, document.failureReason));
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
      isLikelyNonSlipFileName(fileName)
        ? `This looks like a payslip/paystub, not a ${template.id}. Please upload an annual ${template.id} tax slip.`
        : 'Extraction is still processing. Please wait a bit and try upload-to-prefill again.'
    );
  };

  const handleSaveDraft = () => {
    localStorage.setItem(draftStorageKey, JSON.stringify(formData));
    setStatusMessage(`${template.id} draft saved.`);
    setErrors(prev => ({ ...prev, form: '' }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setStatusMessage(null);

    const validation = validateSlipForm(template, formData);
    if (!validation.success) {
      setErrors(validation.errors);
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
            type: template.gqlType,
            employerName: validation.data.issuerName,
            taxYear: validation.data.taxYear,
            slipDate: validation.data.slipDate.toISOString(),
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
      if (legacyDraftKey) {
        localStorage.removeItem(legacyDraftKey);
      }
      onBack();
    } catch {
      setErrors(prev => ({
        ...prev,
        form: prev.form || `Failed to create entries from this ${template.id}.`,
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
      if (isLikelyNonSlipFileName(file.name)) {
        throw new Error(
          `This looks like a payslip/paystub, not a ${template.id}. Please upload an annual ${template.id} tax slip.`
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
      const { patch, updatedFields } = extractSlipPrefillPatch(template, extracted.decryptedData);

      if (updatedFields.size === 0) {
        throw new Error(`No ${template.id} fields could be prefilled from this document.`);
      }

      setFormData(prev => ({ ...prev, ...patch }));
      setPrefilledFields(updatedFields);
      setPrefilledFileName(extracted.fileName);
      setStatusMessage(
        `Prefilled ${updatedFields.size} field(s) from ${extracted.fileName}. Please review before submitting.`
      );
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
    (field: string, parser?: 'money' | 'integer') =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const raw = event.target.value;
      const nextValue =
        parser === 'money'
          ? parseMoneyInput(raw)
          : parser === 'integer'
            ? parseIntegerInput(raw)
            : raw;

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

          {/* Slip Type Picker */}
          <Card>
            <CardHeader>
              <button
                type="button"
                onClick={() => setIsSlipPickerOpen(prev => !prev)}
                aria-expanded={isSlipPickerOpen}
                className="w-full flex items-center justify-between gap-4 text-left group cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle>Add from tax slip</CardTitle>
                    {!isSlipPickerOpen && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-50 text-primary-700 border border-primary-200">
                        {template.shortLabel}
                      </span>
                    )}
                  </div>
                  <CardDescription className="mt-1">
                    {isSlipPickerOpen
                      ? 'Choose a Canadian tax slip template. You can fill fields manually or upload your slip to prefill with AI.'
                      : `${template.title} — click to switch slip type`}
                  </CardDescription>
                </div>
                <ChevronDown
                  className={`w-5 h-5 text-neutral-400 group-hover:text-neutral-600 transition-transform duration-200 shrink-0 ${
                    isSlipPickerOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </CardHeader>
            {isSlipPickerOpen && (
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SLIP_TEMPLATE_LIST.map(slip => (
                    <button
                      key={slip.id}
                      type="button"
                      onClick={() => {
                        setSelectedSlipType(slip.id);
                        setIsSlipPickerOpen(false);
                      }}
                      className={`rounded-lg border p-3 text-left transition-colors ${
                        selectedSlipType === slip.id
                          ? 'border-primary-400 bg-primary-50 ring-1 ring-primary-200'
                          : 'border-neutral-200 bg-white'
                      } ${!isFormLocked ? 'hover:border-primary-300 cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}
                      disabled={isFormLocked}
                    >
                      <p className="font-semibold text-neutral-900">{slip.shortLabel}</p>
                      <p className="text-xs font-medium text-neutral-700 mt-0.5">{slip.title}</p>
                      <p className="text-xs text-neutral-500 mt-1">{slip.description}</p>
                    </button>
                  ))}
                </div>
              </CardContent>
            )}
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
                    <CardTitle>{template.shortLabel} details</CardTitle>
                    <CardDescription>
                      Enter your {template.shortLabel} values to generate ledger entries
                      automatically.
                    </CardDescription>
                  </div>
                  <div className="flex flex-col items-start sm:items-end gap-1">
                    <label
                      htmlFor="slip-prefill-upload"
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
                          Upload {template.shortLabel} to prefill
                        </>
                      )}
                    </label>
                    <input
                      id="slip-prefill-upload"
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
              <CardContent className="space-y-6">
                {/* Common Slip Metadata */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      {template.issuerLabel} <span className="text-red-500">*</span>
                      {prefilledFields.has('issuerName') && AI_PREFILLED_BADGE}
                    </label>
                    <Input
                      value={formData.issuerName ?? ''}
                      onChange={handleFieldUpdate('issuerName')}
                      placeholder={template.issuerPlaceholder}
                      className={errors.issuerName ? 'border-red-500' : ''}
                      disabled={isFormLocked}
                      required
                    />
                    {errors.issuerName && (
                      <p className="mt-1 text-sm text-red-600">{errors.issuerName}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      Tax year <span className="text-red-500">*</span>
                      {prefilledFields.has('taxYear') && AI_PREFILLED_BADGE}
                    </label>
                    <select
                      value={formData.taxYear ?? ''}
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
                      Slip date <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="date"
                      value={formData.slipDate ?? ''}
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

                {/* Dynamic Template Sections */}
                {template.sections.map(section => (
                  <div key={section.title} className="pt-2 border-t border-neutral-100">
                    <h3 className="text-sm font-semibold text-neutral-800 mb-1">{section.title}</h3>
                    {section.description && (
                      <p className="text-xs text-neutral-500 mb-3">{section.description}</p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
                      {section.fields.map(field => (
                        <div key={field.key}>
                          <label className="flex items-center flex-wrap gap-1 text-sm font-medium text-neutral-700 mb-2">
                            {field.tooltip ? (
                              <TaxTooltip
                                term={field.tooltip.term}
                                description={field.tooltip.description}
                                example={field.tooltip.example}
                                link={field.tooltip.link}
                                className="font-normal"
                              >
                                <span>
                                  {field.label}
                                  {field.required && <span className="text-red-500 ml-1">*</span>}
                                </span>
                              </TaxTooltip>
                            ) : (
                              <span>
                                {field.label}
                                {field.required && <span className="text-red-500 ml-1">*</span>}
                              </span>
                            )}
                            {prefilledFields.has(field.key) && AI_PREFILLED_BADGE}
                          </label>
                          <Input
                            type="number"
                            step={field.inputType === 'integer' ? '1' : '0.01'}
                            min={0}
                            max={field.inputType === 'integer' ? 12 : undefined}
                            value={formData[field.key] ?? ''}
                            onChange={handleFieldUpdate(field.key, field.inputType)}
                            placeholder={field.placeholder ?? '0.00'}
                            className={errors[field.key] ? 'border-red-500' : ''}
                            disabled={isFormLocked}
                            required={field.required}
                          />
                          {field.helperText && !errors[field.key] && (
                            <p className="mt-1 text-xs text-neutral-500">{field.helperText}</p>
                          )}
                          {errors[field.key] && (
                            <p className="mt-1 text-sm text-red-600">{errors[field.key]}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Generated Ledger Entries Preview */}
            {generatedEntriesPreview.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Entries to be created ({generatedEntriesPreview.length})
                  </CardTitle>
                  <CardDescription>
                    These ledger entries will be linked together under this {template.shortLabel}{' '}
                    slip.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="divide-y divide-neutral-100">
                    {generatedEntriesPreview.map(entry => {
                      const typeConfig = TYPE_CONFIG[entry.type];
                      return (
                        <div
                          key={`${entry.label}-${entry.category}`}
                          className="py-2.5 flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-neutral-900">{entry.label}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-medium ${typeConfig.bgColor} ${typeConfig.color}`}
                            >
                              {typeConfig.label}
                            </span>
                          </div>
                          <span className="font-semibold text-neutral-900">
                            CAD $
                            {entry.amount.toLocaleString('en-CA', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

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
