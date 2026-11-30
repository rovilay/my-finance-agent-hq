'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Circle, ChevronDown, ChevronRight, BookOpen } from 'lucide-react';
import Link from 'next/link';
import { useGetMyOnboardingQuery, useGetLedgerQuery } from '@/lib/graphql';
import { GUIDE_ROUTE } from '@/lib/constants';

export const getTaxEstimateViewedKey = (entityId: string) => `tax-estimate-viewed:${entityId}`;

// ─── Slip map ─────────────────────────────────────────────────────────────────

const SLIP_MAP: Record<string, { code: string; label: string; hasSlipForm?: boolean }> = {
  employment: { code: 'T4', label: 'Employment income (T4)', hasSlipForm: true },
  contract: { code: 'T4A', label: 'Contract / self-employment (T4A)', hasSlipForm: true },
  savings: { code: 'T5', label: 'Investment income (T5)', hasSlipForm: true },
  funds: { code: 'T3', label: 'Mutual fund / ETF distributions (T3)', hasSlipForm: true },
  studies: { code: 'T2202', label: 'Tuition certificate (T2202)', hasSlipForm: true },
  ei: { code: 'T4E', label: 'Employment Insurance (T4E)' },
};

const DEFAULT_SOURCES = ['employment', 'savings'];

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChecklistStep {
  id: string;
  label: string;
  description: string;
  href: string;
  done: boolean;
  always?: boolean;
}

interface OnboardingChecklistProps {
  entityId: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function OnboardingChecklist({ entityId }: OnboardingChecklistProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [hasViewedTaxEstimate, setHasViewedTaxEstimate] = useState(false);
  const didAutoCollapseRef = useRef(false);

  const { data: onboardingData } = useGetMyOnboardingQuery();
  const onboarding = onboardingData?.myOnboarding;
  const sources = onboarding?.incomeSources ?? DEFAULT_SOURCES;

  const { data: ledgerData } = useGetLedgerQuery({
    variables: {
      entityId,
      pagination: { skip: 0, take: 100 },
    },
  });

  useEffect(() => {
    try {
      setHasViewedTaxEstimate(
        window.localStorage.getItem(getTaxEstimateViewedKey(entityId)) === 'true'
      );
    } catch {
      setHasViewedTaxEstimate(false);
    }
  }, [entityId]);

  const { submittedSlipCodes, hasEntries } = useMemo(() => {
    const codes = new Set<string>();
    const entries = ledgerData?.financialEntries.items ?? [];

    for (const entry of entries) {
      if (entry.slip?.type) {
        codes.add(entry.slip.type.toUpperCase());
      }
    }

    return {
      submittedSlipCodes: codes,
      hasEntries: entries.length > 0,
    };
  }, [ledgerData]);

  const slipSteps: ChecklistStep[] = sources
    .filter(s => SLIP_MAP[s])
    .map(s => {
      const slip = SLIP_MAP[s];
      return {
        id: `slip-${s}`,
        label: `Add your ${slip.code}`,
        description: slip.label,
        href: slip.hasSlipForm ? `/entities/${entityId}/entries/slips/new` : GUIDE_ROUTE,
        done: submittedSlipCodes.has(slip.code),
      };
    });

  const steps: ChecklistStep[] = [
    ...(onboarding
      ? [
          {
            id: 'start-here',
            label: 'Complete "Start Here"',
            description: 'Personalized tax checklist ready',
            href: '/start',
            done: true,
            always: true,
          },
        ]
      : [
          {
            id: 'start-here',
            label: 'Complete "Start Here"',
            description: 'Answer a few questions for a personalized checklist',
            href: '/start',
            done: false,
            always: true,
          },
        ]),
    ...slipSteps,
    {
      id: 'add-entries',
      label: 'Add your tax slips or entries',
      description: 'Fill manually or upload a slip to prefill with AI',
      href: `/entities/${entityId}/entries/slips/new`,
      done: hasEntries,
    },
    {
      id: 'review',
      label: 'Review your financial entries',
      description: 'Confirm your income, deductions, credits, and tax paid',
      href: `/entities/${entityId}/entries`,
      done: hasEntries,
    },
    {
      id: 'summary',
      label: 'Check your tax estimate',
      description: 'See what you may owe or get back',
      href: `/entities/${entityId}/tax`,
      done: hasEntries && hasViewedTaxEstimate,
    },
  ];

  const doneCount = steps.filter(s => s.done).length;
  const totalCount = steps.length;
  const allComplete = totalCount > 0 && doneCount === totalCount;

  useEffect(() => {
    if (allComplete && !didAutoCollapseRef.current) {
      setIsOpen(false);
      didAutoCollapseRef.current = true;
    } else if (!allComplete) {
      didAutoCollapseRef.current = false;
    }
  }, [allComplete]);

  return (
    <div className="bg-white border border-neutral-200 rounded-xl shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsOpen(prev => !prev)}
          aria-expanded={isOpen}
          className="flex-1 flex items-center justify-between gap-3 text-left group cursor-pointer"
        >
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-neutral-900">Filing checklist</h2>
              {allComplete && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                  <CheckCircle2 className="w-3 h-3" />
                  All done
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-500 mt-0.5">
              {doneCount} of {totalCount} steps complete
            </p>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-neutral-400 group-hover:text-neutral-600 transition-transform duration-200 shrink-0 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
        {!onboarding && (
          <Link
            href="/start"
            className="text-xs text-primary-600 font-medium hover:underline flex items-center gap-1 shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Personalise
          </Link>
        )}
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-neutral-100">
        <div
          className={`h-1 transition-all duration-500 ${
            allComplete ? 'bg-emerald-500' : 'bg-primary-500'
          }`}
          style={{ width: `${Math.round((doneCount / totalCount) * 100)}%` }}
        />
      </div>

      {/* Steps */}
      {isOpen && (
        <ul className="divide-y divide-neutral-50">
          {steps.map(step => (
            <li key={step.id}>
              <Link
                href={step.href}
                className="flex items-center gap-3 px-5 py-3.5 hover:bg-neutral-50 transition-colors group"
              >
                {step.done ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <Circle className="w-5 h-5 text-neutral-300 shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm font-medium ${step.done ? 'text-neutral-400 line-through' : 'text-neutral-900'}`}
                  >
                    {step.label}
                  </p>
                  <p className="text-xs text-neutral-500 truncate">{step.description}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-neutral-300 group-hover:text-neutral-500 shrink-0 transition-colors" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
