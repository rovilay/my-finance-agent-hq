import { useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  Button,
  Tabs,
  Tab,
  Container,
  ConfirmationModal,
} from '@/components/ui';
import {
  Plus,
  Package,
  Loader2,
  FileText,
  PenLine,
  ReceiptText,
  Link2,
  Trash2,
  Building2,
  Calculator,
} from 'lucide-react';
import Link from 'next/link';
import { BackButton } from '../BackButton';
import {
  FinancialEntry,
  FinancialType,
  useDeleteFinancialEntryMutation,
  useGetLedgerQuery,
} from '@/lib/graphql/generated';
import { TYPE_CONFIG, formatUtcCalendarDate } from './constants';
import EntryInfoModal from './EntryInfoModal';
import { Pagination } from '../Pagination';
import { usePagination } from '@/hooks/usePagination';
import { supportedTaxYears } from '@hq/validation-schema';

interface EntityEntriesPageProps {
  entityId: string;
  onBack: () => void;
}

export default function EntityEntriesPage({ entityId, onBack }: EntityEntriesPageProps) {
  const { take, skip, handleLoadMore, handleLoadPrevious } = usePagination({});
  const [selectedEntry, setSelectedEntry] = useState<FinancialEntry | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<FinancialType | 'ALL'>('ALL');
  const [selectedTaxYear, setSelectedTaxYear] = useState<string>('ALL');
  const [selectedSlipGroupId, setSelectedSlipGroupId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [entryIdPendingDelete, setEntryIdPendingDelete] = useState<string | null>(null);

  const { data, loading, error } = useGetLedgerQuery({
    variables: {
      entityId,
      taxYear: selectedTaxYear === 'ALL' ? undefined : selectedTaxYear,
      pagination: { skip, take },
    },
  });
  const [deleteFinancialEntry, { loading: deletingEntry }] = useDeleteFinancialEntryMutation({
    refetchQueries: ['GetLedger', 'GetTaxProjection'],
    awaitRefetchQueries: true,
  });

  const handleDeleteEntry = async (entryId: string): Promise<boolean> => {
    setDeleteError(null);
    try {
      await deleteFinancialEntry({
        variables: { id: entryId },
      });
      if (selectedEntry?.id === entryId) {
        setIsModalOpen(false);
        setSelectedEntry(null);
      }
      return true;
    } catch (mutationError) {
      setDeleteError(
        mutationError instanceof Error
          ? mutationError.message
          : 'Failed to delete entry. Please try again.'
      );
      return false;
    }
  };

  const allEntries = data?.financialEntries.items || [];
  const entries = allEntries.filter(entry => {
    const matchesType = selectedType === 'ALL' || entry.type === selectedType;
    const matchesSlipGroup = !selectedSlipGroupId || entry.slipId === selectedSlipGroupId;
    return matchesType && matchesSlipGroup;
  });
  const total = data?.financialEntries.total || 0;
  const hasMore = data?.financialEntries.hasMore || false;
  const pendingDeleteEntry = allEntries.find(entry => entry.id === entryIdPendingDelete) ?? null;
  const selectedSlip = selectedSlipGroupId
    ? (allEntries.find(entry => entry.slipId === selectedSlipGroupId)?.slip ?? null)
    : null;

  // Generate tabs with counts
  const tabs: Tab[] = useMemo(
    () => [
      {
        id: 'ALL',
        label: 'All',
      },
      {
        id: FinancialType.Income,
        label: 'Income',
      },
      {
        id: FinancialType.Deduction,
        label: 'Deductions',
      },
      {
        id: FinancialType.Credit,
        label: 'Credits',
      },
      {
        id: FinancialType.TaxPaid,
        label: 'Tax Paid',
      },
    ],
    [allEntries]
  );

  return (
    <div className="min-h-screen bg-neutral-50">
      <Container className="py-12">
        {/* Header */}
        <div className="mb-8">
          <BackButton onClick={onBack} text="Back to Tax Profile" />

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-neutral-900 mb-2">Financial Entries</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/entities/${entityId}/entries/slips/new`}>
                <Button variant="primary" size="lg">
                  <ReceiptText className="w-5 h-5 mr-2" />
                  Add from tax slip
                </Button>
              </Link>
              <Link href={`/entities/${entityId}/entries/create`}>
                <Button variant="outline" size="lg">
                  <Plus className="w-5 h-5 mr-2" />
                  New Entry
                </Button>
              </Link>
              <Link href={`/entities/${entityId}/tax`}>
                <Button variant="outline" size="lg">
                  <Calculator className="w-5 h-5 mr-2" />
                  Tax Summary
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Filter Tabs & Tax Year Filter */}
        {!loading && !error && (allEntries.length > 0 || selectedTaxYear !== 'ALL') && (
          <div className="mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <Tabs
                tabs={tabs}
                activeTab={selectedType}
                onTabChange={tabId => setSelectedType(tabId as FinancialType | 'ALL')}
              />
              <div className="flex items-center gap-2 shrink-0">
                <label
                  htmlFor="entries-tax-year-filter"
                  className="text-sm font-medium text-neutral-600"
                >
                  Tax year:
                </label>
                <select
                  id="entries-tax-year-filter"
                  value={selectedTaxYear}
                  onChange={e => {
                    setSelectedTaxYear(e.target.value);
                    setSelectedSlipGroupId(null);
                  }}
                  className="px-3 py-1.5 text-sm bg-white border border-neutral-300 rounded-lg text-neutral-900 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="ALL">All years</option>
                  {supportedTaxYears.map(year => (
                    <option key={year} value={String(year)}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {selectedSlipGroupId && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-md border border-violet-200 bg-violet-50 px-3 py-1.5 text-sm text-violet-800">
                <Link2 className="w-4 h-4" />
                {selectedSlip ? (
                  <>
                    Filtering by {selectedSlip.type} slip
                    <span className="font-medium">({selectedSlip.employerName})</span>
                  </>
                ) : (
                  <>
                    Filtering by slip group
                    <span className="font-mono text-xs">{selectedSlipGroupId}</span>
                  </>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => setSelectedSlipGroupId(null)}
                >
                  Clear
                </Button>
              </div>
            )}
            {deleteError && (
              <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {deleteError}
              </div>
            )}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <Card>
            <CardContent className="py-12 text-center">
              <Loader2 className="w-12 h-12 text-primary-500 animate-spin mx-auto mb-4" />
              <p className="text-neutral-500">Loading entries...</p>
            </CardContent>
          </Card>
        )}

        {/* Error State */}
        {error && (
          <Card>
            <CardContent className="py-12 text-center">
              <Package className="w-16 h-16 text-red-300 mx-auto mb-4" />
              <p className="text-red-600 mb-2">Failed to load entries</p>
              <p className="text-sm text-neutral-500">{error.message}</p>
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {!loading && !error && allEntries.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <Package className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
              <p className="text-neutral-500 mb-4">No financial entries yet</p>
              <div className="flex flex-col sm:flex-row justify-center gap-2">
                <Link href={`/entities/${entityId}/entries/slips/new`}>
                  <Button variant="primary">
                    <ReceiptText className="w-4 h-4 mr-2" />
                    Add from tax slip
                  </Button>
                </Link>
                <Link href={`/entities/${entityId}/entries/create`}>
                  <Button variant="outline">
                    <Plus className="w-4 h-4 mr-2" />
                    Create manual entry
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filtered Empty State */}
        {!loading && !error && allEntries.length > 0 && entries.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <Package className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
              <p className="text-neutral-500 mb-2">
                {selectedSlipGroupId
                  ? 'No entries found for this slip group.'
                  : `No entries found for type "${selectedType}"`}
              </p>
              <div className="flex justify-center gap-2">
                <Button onClick={() => setSelectedType('ALL')} variant="outline">
                  Show All Types
                </Button>
                {selectedSlipGroupId && (
                  <Button onClick={() => setSelectedSlipGroupId(null)} variant="outline">
                    Clear Slip Group Filter
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Entries List */}
        {!loading && !error && entries.length > 0 && (
          <div className="space-y-4">
            {entries.map(entry => {
              const config = TYPE_CONFIG[entry.type];
              const Icon = config.icon;

              return (
                <Card
                  key={entry.id}
                  className="group hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => {
                    setSelectedEntry(entry);
                    setIsModalOpen(true);
                    setDeleteError(null);
                  }}
                >
                  <CardContent className="p-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className={`p-3 rounded-lg ${config.bgColor}`}>
                          <Icon className={`w-6 h-6 ${config.color}`} />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-1">
                            <h3 className="font-semibold text-neutral-900">{entry.category}</h3>
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-medium ${config.bgColor} ${config.color}`}
                            >
                              {config.label}
                            </span>
                            {entry.slipId ? (
                              <>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-violet-50 text-violet-700">
                                  <Link2 className="w-3 h-3" />
                                  {entry.slip ? `${entry.slip.type} Slip` : 'Slip'}
                                </span>
                                {entry.slip?.employerName && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                                    <Building2 className="w-3 h-3" />
                                    {entry.slip.employerName}
                                  </span>
                                )}
                                {entry.slip?.sourceDocumentId && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                                    <FileText className="w-3 h-3" />
                                    From document
                                  </span>
                                )}
                              </>
                            ) : (
                              <>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-neutral-100 text-neutral-500">
                                  <PenLine className="w-3 h-3" />
                                  Manual entry
                                </span>
                                {entry.source && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                                    <Building2 className="w-3 h-3" />
                                    {entry.source}
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-xs text-neutral-500">
                            <span>{formatUtcCalendarDate(entry.date, 'short')}</span>
                            <span>•</span>
                            <span>Tax Year {entry.taxYear}</span>
                          </div>
                        </div>
                      </div>
                      <div className="relative flex items-center justify-end">
                        <div className="text-right">
                          <div className="text font-bold text-neutral-900">
                            {entry.currency} $
                            {entry.amount.toLocaleString('en-CA', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </div>
                        </div>
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-end opacity-0 transition duration-200 group-hover:opacity-100">
                          <div className="pointer-events-auto flex items-center gap-2 bg-gradient-to-l from-neutral-50/95 via-neutral-50/75 to-transparent pl-10">
                            <button
                              type="button"
                              aria-label="Delete entry"
                              title="Delete entry"
                              className="rounded-md border border-red-200 bg-white/95 p-2 text-red-600 shadow-sm transition hover:bg-red-50 disabled:cursor-not-allowed"
                              onClick={event => {
                                event.stopPropagation();
                                setDeleteError(null);
                                setEntryIdPendingDelete(entry.id);
                              }}
                              disabled={deletingEntry}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            <Pagination
              take={take}
              skip={skip}
              total={total}
              hasMore={hasMore}
              handleLoadPrevious={handleLoadPrevious}
              handleLoadMore={handleLoadMore}
            />
          </div>
        )}
      </Container>

      <EntryInfoModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedEntry(null);
          setDeleteError(null);
        }}
        entry={selectedEntry}
        onViewSlipGroup={slipGroupId => {
          setSelectedSlipGroupId(slipGroupId);
        }}
        onRequestDeleteEntry={entryId => {
          setDeleteError(null);
          setEntryIdPendingDelete(entryId);
        }}
        isDeletingEntry={deletingEntry}
        deleteError={deleteError}
      />

      <ConfirmationModal
        isOpen={Boolean(pendingDeleteEntry)}
        onClose={() => {
          if (deletingEntry) return;
          setEntryIdPendingDelete(null);
        }}
        onConfirm={async () => {
          if (!entryIdPendingDelete) return;
          const didDelete = await handleDeleteEntry(entryIdPendingDelete);
          if (didDelete) {
            setEntryIdPendingDelete(null);
          }
        }}
        title="Delete entry"
        description={`Delete "${pendingDeleteEntry?.category ?? 'this entry'}" permanently? This action cannot be undone.`}
        confirmText="Delete entry"
        isConfirming={deletingEntry}
        error={deleteError}
      />
    </div>
  );
}
