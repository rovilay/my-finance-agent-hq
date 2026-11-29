/* global describe, expect, it, jest */
import { TaxService } from './tax.service';
import { FinancialType } from '../financial-entry/models/financial-entry.model';

jest.mock('../financial-entry/financial-entry.service', () => ({
  FinancialEntryService: class FinancialEntryService {},
}));
jest.mock('../fiscal-entity/fiscal-entity.service', () => ({
  FiscalEntityService: class FiscalEntityService {},
}));

describe('TaxService', () => {
  it('separates CPP, CPP2, and EI from income tax paid and applies deductions and credits', async () => {
    const entries = [
      {
        id: '1',
        entityId: 'entity-1',
        type: FinancialType.income,
        category: 'Employment Income',
        amount: 90000,
        currency: 'CAD',
        date: new Date('2026-01-01'),
        taxYear: '2026',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '2',
        entityId: 'entity-1',
        type: FinancialType.taxPaid,
        category: 'Federal Tax Withheld',
        amount: 15000,
        currency: 'CAD',
        date: new Date('2026-01-01'),
        taxYear: '2026',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '3',
        entityId: 'entity-1',
        type: FinancialType.taxPaid,
        category: 'CPP Contributions',
        amount: 4034.1,
        currency: 'CAD',
        date: new Date('2026-01-01'),
        taxYear: '2026',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '4',
        entityId: 'entity-1',
        type: FinancialType.taxPaid,
        category: 'CPP2 Contributions',
        amount: 396,
        currency: 'CAD',
        date: new Date('2026-01-01'),
        taxYear: '2026',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '5',
        entityId: 'entity-1',
        type: FinancialType.taxPaid,
        category: 'EI Premiums',
        amount: 1077.48,
        currency: 'CAD',
        date: new Date('2026-01-01'),
        taxYear: '2026',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const financialService = {
      findByEntity: jest.fn().mockResolvedValue(entries),
    };
    const fiscalEntityService = {
      findProvinceByEntityId: jest.fn().mockResolvedValue('Ontario'),
    };

    const service = new TaxService(
      financialService as any,
      fiscalEntityService as any,
    );

    const projection = await service.calculateProjection('entity-1', '2026');

    expect(projection.taxPaidTotal).toBe(15000);
    expect(projection.cppContributions).toBe(4034.1);
    expect(projection.cpp2Contributions).toBe(396);
    expect(projection.eiPremiums).toBe(1077.48);

    // Enhanced CPP (4034.1 * 1 / 5.95 ≈ 678.00) + CPP2 (396) = 1074.00
    expect(projection.payrollDeductions).toBeCloseTo(1074, 1);
    expect(projection.deductionsTotal).toBeCloseTo(1074, 1);
    expect(projection.taxableIncome).toBeCloseTo(90000 - 1074, 1);

    // Base CPP (4034.1 * 4.95 / 5.95 ≈ 3356.10) + EI (1077.48) = 4433.58 * 0.2005 ≈ 888.93
    expect(projection.payrollCredits).toBeCloseTo(888.93, 1);
    expect(projection.creditsApplied).toBeGreaterThan(3061);
  });

  it('returns a negative totalTaxLiability (refund) when income tax paid exceeds net tax', async () => {
    const entries = [
      {
        id: '1',
        entityId: 'entity-1',
        type: FinancialType.income,
        category: 'Employment Income',
        amount: 60000,
        currency: 'CAD',
        date: new Date('2026-01-01'),
        taxYear: '2026',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '2',
        entityId: 'entity-1',
        type: FinancialType.taxPaid,
        category: 'Federal Tax Withheld',
        amount: 15000,
        currency: 'CAD',
        date: new Date('2026-01-01'),
        taxYear: '2026',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const service = new TaxService(
      { findByEntity: jest.fn().mockResolvedValue(entries) } as any,
      { findProvinceByEntityId: jest.fn().mockResolvedValue('Ontario') } as any,
    );

    const projection = await service.calculateProjection('entity-1', '2026');
    const expectedNetTax = Math.max(
      0,
      projection.totalTax - projection.creditsApplied,
    );

    expect(projection.totalTaxLiability).toBeLessThan(0);
    expect(projection.totalTaxLiability).toBeCloseTo(expectedNetTax - 15000, 2);
  });
});
