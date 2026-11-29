import {
  Injectable,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { FinancialEntryService } from '../financial-entry/financial-entry.service';
import { FiscalEntityService } from '../fiscal-entity/fiscal-entity.service';
import {
  FinancialEntry,
  FinancialType,
} from '../financial-entry/models/financial-entry.model';
import { TaxProjection } from './models/tax.model';
import {
  calculateCanadaFederalTax,
  calculateProvincialTax,
  calculateBasicPersonalAmountCredit,
  calculatePayrollContributionsTaxImpact,
} from '@hq/tools';
import { SupportedTaxYear, taxYearSchema } from '@hq/validation-schema';

@Injectable()
export class TaxService {
  constructor(
    private readonly financialService: FinancialEntryService,
    private readonly fiscalEntityService: FiscalEntityService,
  ) {}

  async calculateProjection(
    entityId: string,
    taxYear: string,
  ): Promise<TaxProjection> {
    console.log(
      `[TaxService] 🚀 Starting Progressive Tax Calculation | Entity: ${entityId} | Year: ${taxYear}`,
    );

    try {
      // Validate tax year using Zod schema
      const validationResult = taxYearSchema.safeParse(taxYear);

      if (!validationResult.success) {
        throw new BadRequestException(
          validationResult.error.errors[0]?.message ||
            'Invalid tax year: enter a supported year (e.g., 2025, 2026)',
        );
      }

      // taxYearSchema coerces to number and refines to SupportedTaxYear
      const year: SupportedTaxYear = validationResult.data;

      const province =
        await this.fiscalEntityService.findProvinceByEntityId(entityId);

      const entries = await this.financialService.findByEntity(
        entityId,
        taxYear,
      );

      const totalIncome = this.sumByType(entries, FinancialType.income);
      const entryDeductions = this.sumByType(entries, FinancialType.deduction);
      const userCredits = this.sumByType(entries, FinancialType.credit);

      // Separate payroll contributions (CPP, CPP2, EI) from income tax withheld
      const cppContributions = this.sumByCategory(entries, [
        'cpp contributions',
        'cpp1 contributions',
      ]);
      const cpp2Contributions = this.sumByCategory(entries, [
        'cpp2 contributions',
      ]);
      const eiPremiums = this.sumByCategory(entries, [
        'ei premiums',
        'ei contributions',
      ]);
      const incomeTaxPaid = entries
        .filter(
          (e) =>
            e.type === FinancialType.taxPaid &&
            !this.isPayrollContributionCategory(e.category),
        )
        .reduce((sum, e) => sum + e.amount, 0);

      const payrollImpact = calculatePayrollContributionsTaxImpact({
        cppContributions,
        cpp2Contributions,
        eiPremiums,
        taxYear: year,
        province,
      });

      const totalDeductions =
        entryDeductions + payrollImpact.totalPayrollDeductions;
      const taxableIncome = Math.max(0, totalIncome - totalDeductions);

      // 1. Calculate Federal Tax
      const federalTax = calculateCanadaFederalTax(taxableIncome, year);

      // 2. Calculate Provincial Tax
      const provincialTax = calculateProvincialTax(
        taxableIncome,
        province,
        year,
      );

      // 3. Totals
      const totalTax = federalTax + provincialTax;

      // Basic Personal Amount (BPA) + Base CPP & EI non-refundable credits
      const bpaCredit = calculateBasicPersonalAmountCredit(year, province);
      const totalCredits = bpaCredit + payrollImpact.totalPayrollCredits;

      // Non-refundable credits reduce tax down to $0; prepayments can create a refund (negative)
      const netTaxAfterCredits = Math.max(0, totalTax - totalCredits);
      const totalTaxLiability = Number(
        (netTaxAfterCredits - incomeTaxPaid).toFixed(2),
      );

      const result: TaxProjection = {
        entityId,
        taxYear,
        province,
        totalIncome,
        taxableIncome,
        federalTax,
        provincialTax,
        totalTax,
        creditsApplied: totalCredits,
        totalTaxLiability,
        effectiveTaxRate: totalIncome > 0 ? (totalTax / totalIncome) * 100 : 0,
        // Entry type summaries
        incomeTotal: totalIncome,
        deductionsTotal: totalDeductions,
        creditsTotal: userCredits,
        taxPaidTotal: incomeTaxPaid,
        cppContributions,
        cpp2Contributions,
        eiPremiums,
        payrollDeductions: payrollImpact.totalPayrollDeductions,
        payrollCredits: payrollImpact.totalPayrollCredits,
      };

      console.log(
        `[TaxService] ✅ Calculation successful for ${entityId}. Final Liability: $${totalTaxLiability.toFixed(2)}`,
      );
      return result;
    } catch (error) {
      console.error(
        `[TaxService] ❌ Calculation failed for Entity: ${entityId}`,
        error,
      );
      throw new InternalServerErrorException(
        'Error calculating tax projection',
      );
    }
  }

  private sumByType(entries: FinancialEntry[], type: FinancialType): number {
    return entries
      .filter((e) => e.type === type)
      .reduce((sum, e) => sum + e.amount, 0);
  }

  private sumByCategory(
    entries: FinancialEntry[],
    normalizedCategories: string[],
  ): number {
    return entries
      .filter((e) =>
        normalizedCategories.includes(e.category.trim().toLowerCase()),
      )
      .reduce((sum, e) => sum + e.amount, 0);
  }

  private isPayrollContributionCategory(category: string): boolean {
    const normalized = category.trim().toLowerCase();
    return (
      normalized === 'cpp contributions' ||
      normalized === 'cpp1 contributions' ||
      normalized === 'cpp2 contributions' ||
      normalized === 'ei premiums' ||
      normalized === 'ei contributions'
    );
  }
}
