/* global beforeEach, describe, expect, it, jest */
import { BadRequestException } from '@nestjs/common';
import type { Express } from 'express';

jest.mock('./document.service', () => ({
  DocumentService: class DocumentService {},
}));
jest.mock('../ai/workflows/extraction.workflow', () => ({
  ExtractionWorkflow: class ExtractionWorkflow {},
}));
jest.mock('../auth/guards/auth.guard', () => ({
  AuthGuard: class AuthGuard {},
}));

import { DocumentController } from './document.controller';
import { RetentionPolicy } from './models/document.model';

describe('DocumentController', () => {
  const mockDocumentService = {
    handleUpload: jest.fn(),
  };
  const mockExtractionWorkflow = {
    initiateExtraction: jest.fn(),
  };

  const controller = new DocumentController(
    mockDocumentService as any,
    mockExtractionWorkflow as any,
  );

  const file = {
    buffer: Buffer.from('file'),
    originalname: 'slip.pdf',
    mimetype: 'application/pdf',
    size: 2048,
  } as Express.Multer.File;

  const request = {
    user: { id: 'user-1' },
    body: {
      entityId: 'entity-1',
      retentionPolicy: RetentionPolicy.verify_and_purge,
    },
  } as any;

  beforeEach(() => {
    jest.clearAllMocks();
    mockDocumentService.handleUpload.mockResolvedValue({
      id: 'doc-1',
      entityId: 'entity-1',
      fileName: 'slip.pdf',
      status: 'uploaded',
      retentionPolicy: RetentionPolicy.verify_and_purge,
      createdAt: new Date(),
      updatedAt: new Date(),
      fileMetadata: { mimeType: 'application/pdf', sizeInKb: 2 },
      wrappedDek: 'wrapped-key',
      extractedData: '{"foo":"bar"}',
    });
  });

  it('triggers extraction when extractData is true', async () => {
    const response = await controller.uploadDocument(file, {
      ...request,
      body: { ...request.body, extractData: true },
    });

    expect(mockExtractionWorkflow.initiateExtraction).toHaveBeenCalledWith(
      'doc-1',
    );
    expect(response.wrappedDek).toBeUndefined();
    expect(response.extractedData).toBeUndefined();
  });

  it('does not trigger extraction when extractData is false', async () => {
    await controller.uploadDocument(file, {
      ...request,
      body: { ...request.body, extractData: false },
    });

    expect(mockExtractionWorkflow.initiateExtraction).not.toHaveBeenCalled();
  });

  it('throws when file is missing', async () => {
    await expect(
      controller.uploadDocument(undefined as any, request),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
