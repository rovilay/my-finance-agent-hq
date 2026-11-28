/* global describe, expect, it, jest */
import { FinancialEntryService } from './financial-entry.service';
import { FinancialType } from './models/financial-entry.model';

jest.mock('@hq/database', () => ({
  DATABASE_CONNECTION: 'DATABASE_CONNECTION',
  financialEntries: {},
  fiscalEntities: {},
  documents: {},
}));
jest.mock('../ai/ai.service', () => ({
  AiService: class AiService {},
}));
jest.mock('../document/gcs.service', () => ({
  GcsService: class GcsService {},
}));
jest.mock('../document/document.service', () => ({
  DocumentService: class DocumentService {},
}));

describe('FinancialEntryService', () => {
  it('invalidates cache for year scope and all-years scope after create', async () => {
    const insertedEntry = {
      id: 'entry-1',
      entityId: 'entity-1',
      type: FinancialType.income,
      category: 'Employment Income',
      amount: '1250.00',
      currency: 'CAD',
      date: new Date('2026-01-10'),
      taxYear: '2026',
      sourceDocumentId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const db = {
      select: jest.fn(() => ({
        from: jest.fn(() => ({
          where: jest.fn(() => ({
            limit: jest.fn().mockResolvedValue([{ id: 'entity-1' }]),
          })),
        })),
      })),
      insert: jest.fn(() => ({
        values: jest.fn(() => ({
          returning: jest.fn().mockResolvedValue([insertedEntry]),
        })),
      })),
    };

    const aiService = {
      invalidateFinancialCache: jest.fn().mockResolvedValue(undefined),
    };

    const service = new FinancialEntryService(
      db as any,
      aiService as any,
      {} as any,
      {} as any,
      {} as any,
    );

    await service.create(
      {
        entityId: 'entity-1',
        type: FinancialType.income,
        category: 'Employment Income',
        amount: 1250,
        currency: 'CAD',
        date: new Date('2026-01-10'),
        taxYear: '2026',
      },
      'user-1',
    );

    expect(aiService.invalidateFinancialCache).toHaveBeenCalledWith(
      'entity-1',
      '2026',
    );
    expect(aiService.invalidateFinancialCache).toHaveBeenCalledWith('entity-1');
    expect(aiService.invalidateFinancialCache).toHaveBeenCalledTimes(2);
  });
});
