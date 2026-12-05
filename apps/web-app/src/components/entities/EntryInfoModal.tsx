'use client';

import { Modal } from '@/components/ui';
import { format } from 'date-fns';
import {
  Calendar,
  DollarSign,
  Tag,
  FileText,
  Clock,
  PenLine,
  Link2,
  Building2,
} from 'lucide-react';
import { TYPE_CONFIG, formatUtcCalendarDate } from './constants';
import { FinancialEntry } from '@/lib/graphql';

interface EntryInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  entry: FinancialEntry | null;
  onViewSlipGroup?: (slipGroupId: string) => void;
  onRequestDeleteEntry?: (entryId: string) => void;
  isDeletingEntry?: boolean;
  deleteError?: string | null;
}

export default function EntryInfoModal({
  isOpen,
  onClose,
  entry,
  onViewSlipGroup,
  onRequestDeleteEntry,
  isDeletingEntry = false,
  deleteError,
}: EntryInfoModalProps) {
  if (!entry) return null;

  const config = TYPE_CONFIG[entry.type as keyof typeof TYPE_CONFIG];
  const Icon = config?.icon;
  const linkedSlipId = entry.slipId;
  const linkedSlip = entry.slip;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Entry Details"
      description="View financial entry information"
      size="lg"
    >
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex items-start gap-4 pb-6 border-b border-neutral-200">
          {config && Icon && (
            <div className={`p-4 rounded-xl ${config.bgColor}`}>
              <Icon className={`w-8 h-8 ${config.color}`} />
            </div>
          )}
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="text-2xl font-bold text-neutral-900">{entry.category}</h3>
              {config && (
                <span
                  className={`px-3 py-1 rounded-full text-sm font-medium ${config.bgColor} ${config.color}`}
                >
                  {config.label}
                </span>
              )}
            </div>
            <div className="text-3xl font-bold text-neutral-900">
              {entry.currency} $
              {entry.amount.toLocaleString('en-CA', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-neutral-500">
              <Calendar className="w-4 h-4" />
              <span className="font-medium">Date</span>
            </div>
            <p className="text-lg font-semibold text-neutral-900">
              {formatUtcCalendarDate(entry.date, 'long')}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-neutral-500">
              <FileText className="w-4 h-4" />
              <span className="font-medium">Tax Year</span>
            </div>
            <p className="text-lg font-semibold text-neutral-900">{entry.taxYear}</p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-neutral-500">
              <DollarSign className="w-4 h-4" />
              <span className="font-medium">Currency</span>
            </div>
            <p className="text-lg font-semibold text-neutral-900">{entry.currency}</p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-neutral-500">
              <Tag className="w-4 h-4" />
              <span className="font-medium">Entry ID</span>
            </div>
            <p className="text-sm font-mono text-neutral-600 break-all">{entry.id}</p>
          </div>

          {!linkedSlipId && (
            <div className="space-y-2 col-span-2">
              <div className="flex items-center gap-2 text-sm text-neutral-500">
                <Building2 className="w-4 h-4" />
                <span className="font-medium">Payer / Employer / Source</span>
              </div>
              {entry.source ? (
                <p className="text-lg font-semibold text-neutral-900">{entry.source}</p>
              ) : (
                <p className="text-sm text-neutral-400 italic">Not specified</p>
              )}
            </div>
          )}
        </div>

        {/* Source */}
        <div className="pt-6 border-t border-neutral-200">
          <div className="flex items-center gap-2 text-sm text-neutral-500 mb-3">
            {linkedSlipId ? <Link2 className="w-4 h-4" /> : <PenLine className="w-4 h-4" />}
            <span className="font-medium">Source</span>
          </div>
          {linkedSlipId ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-violet-50 text-violet-800 border border-violet-100">
                <Link2 className="w-4 h-4" />
                {linkedSlip ? `From ${linkedSlip.type} slip` : 'From tax slip'}
              </span>
              {linkedSlip?.sourceDocumentId && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-blue-50 text-blue-800 border border-blue-100">
                  <FileText className="w-4 h-4" />
                  Extracted from document
                </span>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-neutral-50 text-neutral-700 border border-neutral-200">
                <PenLine className="w-4 h-4" />
                Added manually
              </span>
            </div>
          )}
        </div>

        {linkedSlipId && (
          <div className="pt-6 border-t border-neutral-200">
            <div className="flex items-center gap-2 text-sm text-neutral-500 mb-3">
              <Link2 className="w-4 h-4" />
              <span className="font-medium">Linked slip</span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              {linkedSlip && (
                <>
                  <div>
                    <div className="flex items-center gap-1.5 text-neutral-500 mb-1">
                      <FileText className="w-4 h-4" />
                      <span>Slip Type</span>
                    </div>
                    <p className="text-neutral-900 font-semibold">{linkedSlip.type}</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-neutral-500 mb-1">
                      <Building2 className="w-4 h-4" />
                      <span>Employer / Issuer</span>
                    </div>
                    <p className="text-neutral-900 font-semibold">{linkedSlip.employerName}</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-neutral-500 mb-1">
                      <Calendar className="w-4 h-4" />
                      <span>Slip Date</span>
                    </div>
                    <p className="text-neutral-900 font-medium">
                      {formatUtcCalendarDate(linkedSlip.slipDate, 'long')}
                    </p>
                  </div>
                </>
              )}
              <div>
                <div className="flex items-center gap-1.5 text-neutral-500 mb-1">
                  <Link2 className="w-4 h-4" />
                  <span>Slip ID</span>
                </div>
                <p className="text-neutral-900 font-mono text-xs break-all">{linkedSlipId}</p>
              </div>
            </div>
            {onViewSlipGroup && (
              <div className="mt-4">
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-md border border-violet-200 bg-violet-50 px-3 py-1.5 text-sm font-medium text-violet-700 hover:bg-violet-100 transition-colors"
                  onClick={() => {
                    if (!linkedSlipId) return;
                    onViewSlipGroup(linkedSlipId);
                    onClose();
                  }}
                >
                  <Link2 className="w-4 h-4" />
                  View related entries in this slip
                </button>
              </div>
            )}
          </div>
        )}

        {/* Timestamps */}
        <div className="pt-6 border-t border-neutral-200">
          <div className="flex items-center gap-2 text-sm text-neutral-500 mb-3">
            <Clock className="w-4 h-4" />
            <span className="font-medium">Timestamps</span>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-neutral-500">Created:</span>{' '}
              <span className="text-neutral-900">
                {format(new Date(entry.createdAt), 'MMM dd, yyyy HH:mm')}
              </span>
            </div>
            <div>
              <span className="text-neutral-500">Updated:</span>{' '}
              <span className="text-neutral-900">
                {format(new Date(entry.updatedAt), 'MMM dd, yyyy HH:mm')}
              </span>
            </div>
          </div>
        </div>

        {onRequestDeleteEntry && (
          <div className="pt-6 border-t border-neutral-200">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-neutral-900">Delete entry</p>
                <p className="text-sm text-neutral-500">
                  This permanently removes only this entry.
                </p>
              </div>
              <button
                type="button"
                className="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
                disabled={isDeletingEntry}
                onClick={() => {
                  onRequestDeleteEntry(entry.id);
                }}
              >
                {isDeletingEntry ? 'Deleting…' : 'Delete this entry'}
              </button>
            </div>
            {deleteError && (
              <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {deleteError}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
