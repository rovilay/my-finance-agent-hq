/* global describe, expect, it, jest */
import { FinancialEntryService } from './financial-entry.service';
import { FinancialType, TaxSlipType } from './models/financial-entry.model';

jest.mock('@hq/database', () => ({
  DATABASE_CONNECTION: 'DATABASE_CONNECTION',
  financialEntries: {
    id: 'id',
    entityId: 'entityId',
    taxYear: 'taxYear',
    slipId: 'slipId',
    createdAt: 'createdAt',
    date: 'date',
    amount: 'amount',
    category: 'category',
  },
  financialSlips: { id: 'id' },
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
      slipId: null,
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

  it('returns joined slip data for slip-linked entries in findByEntityPaginated', async () => {
    const slipDate = new Date('2026-02-01');
    const joinedRows = [
      {
        financial_entries: {
          id: 'entry-1',
          entityId: 'entity-1',
          slipId: 'slip-1',
          type: FinancialType.income,
          category: 'Employment Income',
          amount: '85000.00',
          currency: 'CAD',
          date: slipDate,
          taxYear: '2026',
          metadata: {},
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        financial_slips: {
          id: 'slip-1',
          entityId: 'entity-1',
          type: TaxSlipType.T4,
          employerName: 'Acme Corp',
          taxYear: '2026',
          slipDate,
          sourceDocumentId: 'doc-1',
          metadata: {},
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
      {
        financial_entries: {
          id: 'entry-2',
          entityId: 'entity-1',
          slipId: null,
          type: FinancialType.deduction,
          category: 'RRSP Contribution',
          amount: '5000.00',
          currency: 'CAD',
          date: slipDate,
          taxYear: '2026',
          metadata: {},
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        financial_slips: null,
      },
    ];

    const orderBy = jest.fn(() => ({
      limit: jest.fn(() => ({
        offset: jest.fn().mockResolvedValue(joinedRows),
      })),
    }));

    const db = {
      select: jest.fn(() => ({
        from: jest.fn(() => ({
          leftJoin: jest.fn(() => ({
            where: jest.fn(() => ({
              orderBy,
            })),
          })),
        })),
      })),
    };

    const service = new FinancialEntryService(
      db as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    const result = await service.findByEntityPaginated('entity-1', '2026', {
      skip: 0,
      take: 10,
    });

    expect(orderBy).toHaveBeenCalledTimes(1);
    expect(result.items).toHaveLength(2);
    expect(result.items[0].slipId).toBe('slip-1');
    expect(result.items[0].slip).toEqual({
      id: 'slip-1',
      type: TaxSlipType.T4,
      employerName: 'Acme Corp',
      taxYear: '2026',
      slipDate,
      sourceDocumentId: 'doc-1',
    });
    expect(result.items[1].slipId).toBeUndefined();
    expect(result.items[1].slip).toBeUndefined();
  });
});
