/* global beforeEach, describe, expect, it, jest */
jest.mock('@hq/database', () => ({
  DATABASE_CONNECTION: 'DATABASE_CONNECTION',
  documents: {},
}));
jest.mock('./gcs.service', () => ({
  GcsService: class GcsService {},
}));
jest.mock(
  'src/config/env',
  () => ({
    envConfig: { KEY: 'envConfig' },
  }),
  { virtual: true },
);
jest.mock('../ai/workflows/extraction.workflow', () => ({
  ExtractionWorkflow: class ExtractionWorkflow {},
}));

import { DocumentService } from './document.service';
import { DocumentStatus, RetentionPolicy } from './models/document.model';

describe('DocumentService', () => {
  const baseDoc = {
    id: 'doc-1',
    userId: 'user-1',
    entityId: 'entity-1',
    fileName: 'slip.pdf',
    fileMetadata: { mimeType: 'application/pdf', sizeInKb: 100 },
    status: DocumentStatus.processed,
    retentionPolicy: RetentionPolicy.verify_and_purge,
    storagePath: 'users/u/entities/e/slip.enc',
    wrappedDek: 'wrapped-key',
    kmsKeyId: 'kms-key',
    extractedData: null,
    failureReason: null,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    purgedAt: null,
  };

  let foundDoc: any;
  let lastUpdateSetPayload: Record<string, unknown>;
  let gcsDelete: ReturnType<typeof jest.fn>;
  let service: DocumentService;

  beforeEach(() => {
    foundDoc = { ...baseDoc };
    lastUpdateSetPayload = {};
    gcsDelete = jest.fn().mockResolvedValue(undefined);

    const db = {
      query: {
        documents: {
          findFirst: jest
            .fn()
            .mockImplementation(() => Promise.resolve(foundDoc)),
        },
      },
      update: jest.fn(() => ({
        set: jest.fn((payload: Record<string, unknown>) => {
          lastUpdateSetPayload = payload;
          return {
            where: jest.fn(() => ({
              returning: jest.fn(() =>
                Promise.resolve([
                  {
                    ...foundDoc,
                    ...payload,
                  },
                ]),
              ),
            })),
          };
        }),
      })),
    };

    service = new DocumentService(
      db as any,
      { GCP_KMS_KEY_ID: 'kms-key' } as any,
      { delete: gcsDelete } as any,
      {} as any,
      {} as any,
    );
  });

  it('marks document as failed when user rejects extraction', async () => {
    const result = await service.finalizeDocumentExtraction('doc-1', false);

    expect(result.status).toBe(DocumentStatus.failed);
    expect(lastUpdateSetPayload.status).toBe(DocumentStatus.failed);
    expect(gcsDelete).not.toHaveBeenCalled();
  });

  it('marks document as verified when approved and user keeps file', async () => {
    const result = await service.finalizeDocumentExtraction(
      'doc-1',
      true,
      true,
    );

    expect(result.status).toBe(DocumentStatus.verified);
    expect(lastUpdateSetPayload.status).toBe(DocumentStatus.verified);
    expect(gcsDelete).not.toHaveBeenCalled();
  });

  it('purges file when approved and retention policy is verify_and_purge', async () => {
    foundDoc = {
      ...foundDoc,
      retentionPolicy: RetentionPolicy.verify_and_purge,
      storagePath: 'users/u/entities/e/slip.enc',
    };

    const result = await service.finalizeDocumentExtraction('doc-1', true);

    expect(gcsDelete).toHaveBeenCalledWith('users/u/entities/e/slip.enc');
    expect(result.status).toBe(DocumentStatus.purged);
    expect(lastUpdateSetPayload.status).toBe(DocumentStatus.purged);
    expect(lastUpdateSetPayload.storagePath).toBeNull();
  });

  it('markAsFailed persists explicit failure reason', async () => {
    const result = await service.markAsFailed('doc-1', 'values_unreadable');

    expect(result.status).toBe(DocumentStatus.failed);
    expect(result.failureReason).toBe('values_unreadable');
    expect(lastUpdateSetPayload).toMatchObject({
      status: DocumentStatus.failed,
      failureReason: 'values_unreadable',
    });
  });
});
