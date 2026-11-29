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
  FileText,
  Upload as UploadIcon,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import DocumentUploadModal from '@/components/documents/DocumentUploadModal';
import DocumentReviewModal from '@/components/documents/DocumentReviewModal';
import { BackButton } from '../BackButton';
import {
  useGetDocumentsByEntityQuery,
  useDeleteDocumentMutation,
  DocumentStatus,
  type Document,
} from '@/lib/graphql';
import { format } from 'date-fns';
import { Pagination } from '../Pagination';
import { usePagination } from '@/hooks/usePagination';
import { STATUS_CONFIG, FAILURE_CONFIG, getFailureReason } from './constants';
import clsx from 'clsx';

interface EntityDocumentsPageProps {
  entityId: string;
  onBack: () => void;
}

export default function EntityDocumentsPage({ entityId, onBack }: EntityDocumentsPageProps) {
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [reviewDocument, setReviewDocument] = useState<Document | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<DocumentStatus | 'ALL'>('ALL');
  const [documentIdPendingDelete, setDocumentIdPendingDelete] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { take, skip, handleLoadMore, handleLoadPrevious } = usePagination({});

  const { data, loading, error, refetch } = useGetDocumentsByEntityQuery({
    variables: {
      entityId,
      pagination: { skip, take },
      status: selectedStatus === 'ALL' ? undefined : selectedStatus,
    },
  });

  const [deleteDocument, { loading: isDeletingDocument }] = useDeleteDocumentMutation({
    refetchQueries: ['GetDocumentsByEntity'],
  });

  const documents = data?.documentsByEntity.items || [];
  const total = data?.documentsByEntity.total || 0;
  const hasMore = data?.documentsByEntity.hasMore || false;
  const pendingDeleteDocument = documents.find(doc => doc.id === documentIdPendingDelete) ?? null;

  const handleConfirmDeleteDocument = async () => {
    if (!documentIdPendingDelete) return;
    setDeleteError(null);
    try {
      await deleteDocument({
        variables: { id: documentIdPendingDelete },
      });
      if (reviewDocument?.id === documentIdPendingDelete) {
        setReviewDocument(null);
      }
      setDocumentIdPendingDelete(null);
    } catch (mutationError) {
      setDeleteError(
        mutationError instanceof Error
          ? mutationError.message
          : 'Failed to delete document. Please try again.'
      );
    }
  };

  const formatFileSize = (sizeInKb: number) => {
    if (sizeInKb < 1024) {
      return `${sizeInKb.toFixed(1)} KB`;
    }
    return `${(sizeInKb / 1024).toFixed(1)} MB`;
  };

  // Generate tabs with counts
  const tabs: Tab[] = useMemo(
    () => [
      {
        id: 'ALL',
        label: 'All',
      },
      {
        id: DocumentStatus.Uploaded,
        label: 'In Progress',
      },
      {
        id: DocumentStatus.Processed,
        label: 'Needs Review',
      },
      {
        id: DocumentStatus.Verified,
        label: 'Saved',
      },
    ],
    []
  );

  return (
    <div className="min-h-screen bg-neutral-50">
      <Container className="flex flex-col gap-8">
        {/* Header */}
        <div className="self-start">
          <BackButton onClick={onBack} text="Back to Tax Profile" />
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="w-full sm:flex-1">
            <h1 className="text-3xl font-bold text-neutral-900 mb-2">Documents</h1>
            <p className="text-neutral-600">Manage your tax documents and files</p>
          </div>
          <Button
            onClick={() => setIsUploadModalOpen(true)}
            variant="primary"
            size="lg"
            className="w-full sm:w-auto"
          >
            <UploadIcon className="w-5 h-5 mr-2" />
            Upload Document
          </Button>
        </div>

        {/* Filter Tabs */}
        {!loading && !error && (
          <Tabs
            tabs={tabs}
            activeTab={selectedStatus}
            onTabChange={tabId => setSelectedStatus(tabId as DocumentStatus | 'ALL')}
          />
        )}

        {/* Loading State */}
        {loading && (
          <Card>
            <CardContent className="py-12 text-center">
              <Loader2 className="w-12 h-12 text-primary-500 animate-spin mx-auto mb-4" />
              <p className="text-neutral-500">Loading documents...</p>
            </CardContent>
          </Card>
        )}

        {/* Error State */}
        {error && (
          <Card>
            <CardContent className="py-12 text-center">
              <AlertCircle className="w-16 h-16 text-red-300 mx-auto mb-4" />
              <p className="text-red-600 mb-2">Failed to load documents</p>
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {!loading && !error && documents.length === 0 && selectedStatus === 'ALL' && (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
              <p className="text-neutral-500 mb-4">No documents uploaded yet</p>
              <Button onClick={() => setIsUploadModalOpen(true)} variant="primary">
                <UploadIcon className="w-4 h-4 mr-2" />
                Upload Your First Document
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Filtered Empty State */}
        {!loading && !error && documents.length === 0 && selectedStatus !== 'ALL' && (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
              <p className="text-neutral-500 mb-2">No documents match this filter.</p>
              <Button onClick={() => setSelectedStatus('ALL')} variant="outline">
                Show All Documents
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Documents List */}
        {!loading && !error && documents.length > 0 && (
          <div className="space-y-4">
            {documents.map(doc => {
              const config = STATUS_CONFIG[doc.status];
              const StatusIcon = config.icon;

              return (
                <Card
                  key={doc.id}
                  className={clsx(
                    'group border-neutral-200 shadow-sm transition-all duration-300 ease-out hover:shadow-md hover:scale-[1.01]',
                    doc.status === DocumentStatus.Failed && 'cursor-pointer'
                  )}
                >
                  <CardContent className="px-4 py-3 space-y-2">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium text-neutral-900 truncate">{doc.fileName}</h3>
                          <span
                            className={clsx(
                              'text-xs font-medium whitespace-nowrap flex items-center gap-1',
                              config.label ? `px-2 py-0.5 rounded-full ${config.bgColor}` : '',
                              config.color
                            )}
                          >
                            <StatusIcon className={`w-3 h-3 ${config.iconClassName}`} />
                            <span>{config.label}</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-neutral-500">
                          <FileText className="w-4 h-4 text-neutral-400 shrink-0" />
                          <span>{formatFileSize(doc.fileMetadata.sizeInKb)}</span>
                          <span>•</span>
                          <span>Uploaded {format(new Date(doc.createdAt), 'MMM dd, yyyy')}</span>
                          {doc.purgedAt && (
                            <>
                              <span>•</span>
                              <span className="text-neutral-400">
                                Purged {format(new Date(doc.purgedAt), 'MMM dd, yyyy')}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {doc.status === DocumentStatus.Processed && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => setReviewDocument(doc)}
                          >
                            Review
                          </Button>
                        )}
                        {doc.status === DocumentStatus.Verified && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setReviewDocument(doc)}
                          >
                            View data
                          </Button>
                        )}
                        {doc.status === DocumentStatus.Failed && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsUploadModalOpen(true)}
                          >
                            Retry
                          </Button>
                        )}
                        <button
                          type="button"
                          aria-label="Delete document"
                          title="Delete document"
                          className="rounded-md border border-red-200 bg-white/95 p-2 text-red-600 shadow-sm transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                          onClick={event => {
                            event.stopPropagation();
                            setDeleteError(null);
                            setDocumentIdPendingDelete(doc.id);
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {doc.status === DocumentStatus.Failed &&
                      (() => {
                        const reason = getFailureReason(
                          doc.failureReason as Parameters<typeof getFailureReason>[0],
                          doc.fileMetadata.mimeType
                        );
                        const failure = FAILURE_CONFIG[reason];

                        return (
                          <div className="overflow-hidden max-h-0 opacity-0 transition-all duration-300 ease-out group-hover:max-h-24 group-hover:opacity-100">
                            <div className="rounded-md border border-red-100 bg-red-50/70 px-3 py-2 text-sm text-red-700 flex items-start gap-2">
                              <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                              <div>
                                <p className="font-medium">{failure.label}</p>
                                <p className="text-xs text-red-600">{failure.action}</p>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                  </CardContent>
                </Card>
              );
            })}

            <Pagination
              take={take}
              skip={skip}
              total={total}
              hasMore={hasMore}
              handleLoadMore={handleLoadMore}
              handleLoadPrevious={handleLoadPrevious}
            />
          </div>
        )}
      </Container>

      <DocumentUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        entityId={entityId}
        onUploadSuccess={() => {
          refetch();
        }}
      />

      {reviewDocument && (
        <DocumentReviewModal
          isOpen={!!reviewDocument}
          onClose={() => setReviewDocument(null)}
          documentId={reviewDocument.id}
          entityId={entityId}
          fileName={reviewDocument.fileName}
          extractedData={reviewDocument.decryptedData}
          retentionPolicy={reviewDocument.retentionPolicy}
          readOnly={reviewDocument.status === DocumentStatus.Verified}
          onSuccess={() => {
            refetch();
          }}
        />
      )}
      <ConfirmationModal
        isOpen={!!documentIdPendingDelete}
        onClose={() => {
          if (isDeletingDocument) return;
          setDocumentIdPendingDelete(null);
          setDeleteError(null);
        }}
        onConfirm={handleConfirmDeleteDocument}
        title="Delete document?"
        description={
          pendingDeleteDocument
            ? `Permanently delete "${pendingDeleteDocument.fileName}"? Any financial entries you already saved will not be affected.`
            : 'Permanently delete this document? Any financial entries you already saved will not be affected.'
        }
        confirmText="Delete document"
        isConfirming={isDeletingDocument}
        error={deleteError}
      />
    </div>
  );
}
