import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  TrendingUp,
  TrendingDown,
  Minus,
  DollarSign,
  CheckCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { TaxTooltip } from '@/components/ui/TaxTooltip';
import { TAX_GLOSSARY } from '@/lib/tax-glossary';
import {
  calculateFederalTaxBreakdown,
  calculateProvincialTaxBreakdown,
  type TaxBracketSlice,
} from '@hq/tools/client';
import type { SupportedTaxYear } from '@hq/validation-schema';

interface TaxFlowVisualizationProps {
  totalIncome: number;
  deductions: number;
  taxableIncome: number;
  federalTax: number;
  provincialTax: number;
  totalTax: number;
  credits: number;
  taxPaid: number;
  taxLiability: number;
  provinceName: string;
  taxYear?: SupportedTaxYear;
  cppContributions?: number;
  cpp2Contributions?: number;
  eiPremiums?: number;
  payrollDeductions?: number;
  payrollCredits?: number;
}

export const TaxFlowVisualization: React.FC<TaxFlowVisualizationProps> = ({
  totalIncome,
  deductions,
  taxableIncome,
  federalTax,
  provincialTax,
  totalTax,
  credits,
  taxPaid,
  taxLiability,
  provinceName,
  taxYear = 2026,
  cppContributions = 0,
  cpp2Contributions = 0,
  eiPremiums = 0,
  payrollDeductions = 0,
  payrollCredits = 0,
}) => {
  const [showFederalBreakdown, setShowFederalBreakdown] = useState(false);
  const [showProvincialBreakdown, setShowProvincialBreakdown] = useState(false);
  const hasPayrollContributions = cppContributions > 0 || cpp2Contributions > 0 || eiPremiums > 0;

  const federalBreakdown = useMemo(
    () => calculateFederalTaxBreakdown(taxableIncome, taxYear),
    [taxableIncome, taxYear]
  );

  const provincialBreakdown = useMemo(
    () => calculateProvincialTaxBreakdown(taxableIncome, provinceName, taxYear),
    [taxableIncome, provinceName, taxYear]
  );
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-CA', {
      style: 'currency',
      currency: 'CAD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatRate = (rate: number) => `${Number((rate * 100).toFixed(2))}%`;

  const formatRange = (slice: TaxBracketSlice) =>
    slice.max === null
      ? `Over ${formatCurrency(slice.min)}`
      : `${formatCurrency(slice.min)} – ${formatCurrency(slice.max)}`;

  const BracketBreakdownTable = ({ slices }: { slices: TaxBracketSlice[] }) => (
    <div className="mt-3 pt-3 border-t border-neutral-200 space-y-1.5 text-xs">
      {slices.map(slice => (
        <div
          key={`${slice.min}-${slice.rate}`}
          className="flex items-center justify-between gap-2 text-neutral-700"
        >
          <span className="truncate">
            {formatRange(slice)} <span className="font-semibold">({formatRate(slice.rate)})</span>
          </span>
          <span className="whitespace-nowrap font-medium">
            {formatCurrency(slice.taxableAmount)} × {formatRate(slice.rate)} ={' '}
            <span className="font-bold text-neutral-900">{formatCurrency(slice.tax)}</span>
          </span>
        </div>
      ))}
    </div>
  );

  const FlowStep = ({
    icon: Icon,
    label,
    amount,
    color,
    description,
  }: {
    icon: React.ElementType;
    label: string;
    amount: number;
    color: string;
    description: string;
  }) => (
    <div className={`p-4 rounded-lg border-2 ${color}`}>
      <div className="flex items-center gap-3 mb-2">
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center ${color.replace('border', 'bg').replace('500', '100')}`}
        >
          <Icon className={`w-5 h-5 ${color.replace('border', 'text')}`} />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-neutral-700">{label}</p>
          <p className="text-2xl font-bold text-neutral-900">{formatCurrency(amount)}</p>
        </div>
      </div>
      <p className="text-xs text-neutral-600 leading-relaxed">{description}</p>
    </div>
  );

  const Arrow = ({ label }: { label?: string }) => (
    <div className="flex flex-col items-center py-2">
      <ArrowDown className="w-6 h-6 text-neutral-400" />
      {label && (
        <span className="text-xs font-medium text-neutral-500 mt-1 px-2 py-1 bg-neutral-100 rounded">
          {label}
        </span>
      )}
    </div>
  );

  return (
    <Card>
      <CardContent className="py-6">
        <h3 className="text-lg font-semibold text-neutral-900 mb-4 flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-primary-600" />
          Your Money's Journey Through Canadian Taxes
        </h3>

        <p className="text-sm text-neutral-600 mb-6">
          Follow your income as it moves through Canada's tax system. Each step is explained in
          simple terms!
        </p>

        <div className="space-y-1">
          {/* Step 1: Total Income */}
          <FlowStep
            icon={TrendingUp}
            label="1. Your Total Income"
            amount={totalIncome}
            color="border-success-500"
            description="All the money you earned this year from work, investments, or other sources."
          />

          <Arrow label="Subtract" />

          {/* Step 2: Deductions */}
          <FlowStep
            icon={TrendingDown}
            label="2. Your Deductions"
            amount={deductions}
            color="border-warning-500"
            description={
              payrollDeductions > 0
                ? `Things that reduce what you're taxed on (like RRSP, RPP, and ${formatCurrency(payrollDeductions)} in Enhanced CPP & CPP2 deductions).`
                : "Things that reduce what you're taxed on (like RRSP contributions). The government says 'We won't tax this part.'"
            }
          />

          <Arrow label="Equals" />

          {/* Step 3: Taxable Income */}
          <FlowStep
            icon={DollarSign}
            label="3. Your Taxable Income"
            amount={taxableIncome}
            color="border-primary-500"
            description="This is what actually gets taxed. It's your income after removing deductions."
          />

          <Arrow label="Apply tax rates" />

          {/* Step 4: Taxes Calculated */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-4 rounded-lg border-2 border-neutral-200 bg-neutral-50">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-neutral-600 mb-1">
                    4a. Federal Tax (Canada)
                  </p>
                  <p className="text-xl font-bold text-neutral-900">{formatCurrency(federalTax)}</p>
                  <p className="text-xs text-neutral-500 mt-1">Funds national programs</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFederalBreakdown(prev => !prev)}
                  className="inline-flex items-center gap-1 rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 transition-colors shrink-0"
                >
                  {showFederalBreakdown ? 'Hide' : 'Brackets'}
                  {showFederalBreakdown ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              {showFederalBreakdown && <BracketBreakdownTable slices={federalBreakdown} />}
            </div>

            <div className="p-4 rounded-lg border-2 border-neutral-200 bg-neutral-50">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-neutral-600 mb-1">
                    4b. Provincial Tax ({provinceName})
                  </p>
                  <p className="text-xl font-bold text-neutral-900">
                    {formatCurrency(provincialTax)}
                  </p>
                  <p className="text-xs text-neutral-500 mt-1">Funds local services</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProvincialBreakdown(prev => !prev)}
                  className="inline-flex items-center gap-1 rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 transition-colors shrink-0"
                >
                  {showProvincialBreakdown ? 'Hide' : 'Brackets'}
                  {showProvincialBreakdown ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              {showProvincialBreakdown && <BracketBreakdownTable slices={provincialBreakdown} />}
            </div>
          </div>

          <div className="text-center py-2">
            <span className="text-sm font-medium text-neutral-500 px-3 py-1 bg-neutral-100 rounded">
              Total: {formatCurrency(totalTax)}
            </span>
          </div>

          <Arrow label="Subtract" />

          {/* Step 5: Credits */}
          <FlowStep
            icon={CheckCircle}
            label="5. Tax Credits Applied"
            amount={credits}
            color="border-success-500"
            description={
              payrollCredits > 0
                ? `Non-refundable tax discounts including Basic Personal Amount plus ${formatCurrency(payrollCredits)} from your Base CPP & EI contributions.`
                : 'Automatic discounts everyone gets (like Basic Personal Amount). These directly reduce your tax.'
            }
          />

          <div className="text-center py-2">
            <span className="text-sm font-medium text-neutral-700 px-3 py-1 bg-neutral-100 rounded">
              Net tax you should pay: {formatCurrency(Math.max(0, totalTax - credits))}
            </span>
          </div>

          <Arrow label="Subtract" />

          {/* Step 6: Already Paid */}
          <FlowStep
            icon={Minus}
            label="6. Tax Already Paid (from T4 / Slips)"
            amount={taxPaid}
            color="border-blue-500"
            description="Income tax your employer already withheld from your paycheques (T4 Box 22) and sent to CRA."
          />

          <Arrow label="Final Result" />

          {/* Step 7: Final Liability */}
          <div
            className={`p-5 rounded-lg border-2 ${
              taxLiability > 0 ? 'border-red-400 bg-red-50' : 'border-emerald-400 bg-emerald-50'
            }`}
          >
            <div className="text-center">
              <p className="text-sm font-medium text-neutral-700 mb-2">
                7. Final Amount {taxLiability > 0 ? 'You Owe' : 'You Get Back'}
              </p>
              <p
                className={`text-4xl font-bold ${
                  taxLiability > 0 ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {formatCurrency(Math.abs(taxLiability))}
              </p>
              {taxLiability > 0 ? (
                <p className="text-sm text-red-700 mt-3">
                  💡 Pay by April 30 to avoid interest charges
                </p>
              ) : (
                <p className="text-sm text-emerald-700 mt-3">
                  🎉 You'll receive this refund from CRA!
                </p>
              )}
            </div>
          </div>
        </div>

        {hasPayrollContributions && (
          <div className="mt-6 p-4 bg-neutral-50 rounded-lg border border-neutral-200">
            <p className="text-sm text-neutral-900 mb-3">
              <TaxTooltip
                term={TAX_GLOSSARY.payrollContributions.term}
                description={TAX_GLOSSARY.payrollContributions.description}
                example={TAX_GLOSSARY.payrollContributions.example}
                link={TAX_GLOSSARY.payrollContributions.link}
              >
                <span className="font-semibold">Payroll Contributions (CPP &amp; EI)</span>
              </TaxTooltip>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              {cppContributions > 0 && (
                <div className="p-3 bg-white rounded-md border border-neutral-200">
                  <p className="text-xs text-neutral-500">
                    <TaxTooltip
                      term={TAX_GLOSSARY.cpp.term}
                      description={TAX_GLOSSARY.cpp.description}
                      example={TAX_GLOSSARY.cpp.example}
                      link={TAX_GLOSSARY.cpp.link}
                    >
                      CPP (Box 16)
                    </TaxTooltip>
                  </p>
                  <p className="text-base font-bold text-neutral-900 mt-0.5">
                    {formatCurrency(cppContributions)}
                  </p>
                  <p className="text-xs text-neutral-500 mt-1">
                    Base → Step 5 credit; Enhanced → Step 2 deduction
                  </p>
                </div>
              )}
              {cpp2Contributions > 0 && (
                <div className="p-3 bg-white rounded-md border border-neutral-200">
                  <p className="text-xs text-neutral-500">
                    <TaxTooltip
                      term={TAX_GLOSSARY.cpp2.term}
                      description={TAX_GLOSSARY.cpp2.description}
                      example={TAX_GLOSSARY.cpp2.example}
                      link={TAX_GLOSSARY.cpp2.link}
                    >
                      CPP2 (Box 16A)
                    </TaxTooltip>
                  </p>
                  <p className="text-base font-bold text-neutral-900 mt-0.5">
                    {formatCurrency(cpp2Contributions)}
                  </p>
                  <p className="text-xs text-neutral-500 mt-1">100% Step 2 deduction</p>
                </div>
              )}
              {eiPremiums > 0 && (
                <div className="p-3 bg-white rounded-md border border-neutral-200">
                  <p className="text-xs text-neutral-500">
                    <TaxTooltip
                      term={TAX_GLOSSARY.ei.term}
                      description={TAX_GLOSSARY.ei.description}
                      example={TAX_GLOSSARY.ei.example}
                      link={TAX_GLOSSARY.ei.link}
                    >
                      EI Premiums (Box 18)
                    </TaxTooltip>
                  </p>
                  <p className="text-base font-bold text-neutral-900 mt-0.5">
                    {formatCurrency(eiPremiums)}
                  </p>
                  <p className="text-xs text-neutral-500 mt-1">Step 5 tax credit</p>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm text-blue-900">
            <strong>For New Canadians:</strong> This flow shows how Canada's "progressive" tax
            system works. You don't pay ONE rate on all your money. Instead, different portions are
            taxed at different rates, and everyone gets automatic Credits to reduce their tax. The
            system is designed to be fair!
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default TaxFlowVisualization;
