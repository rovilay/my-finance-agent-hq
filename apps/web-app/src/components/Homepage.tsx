import { LogoWithText } from '@/components/Logo';
import { Button, Container } from '@/components/ui';
import { GUIDE_ROUTE, LOGIN_ROUTE, SIGNUP_ROUTE } from '@/lib/constants';
import {
  BookOpen,
  FileText,
  CheckCircle,
  ArrowRight,
  MessageCircle,
  Shield,
  Eye,
  BarChart3,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import React from 'react';

function CapabilityCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="card-hover p-6 rounded-xl border border-neutral-200 bg-white space-y-4">
      <div>{icon}</div>
      <h3 className="text-lg font-semibold text-neutral-900">{title}</h3>
      <p className="text-neutral-600 text-sm leading-relaxed">{description}</p>
    </div>
  );
}

function Step({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="text-center space-y-4">
      <div className="w-12 h-12 rounded-full bg-primary-600 text-white font-bold text-xl flex items-center justify-center mx-auto">
        {number}
      </div>
      <h3 className="font-semibold text-neutral-900">{title}</h3>
      <p className="text-sm text-neutral-600 leading-relaxed">{description}</p>
    </div>
  );
}

function SlipCard({
  code,
  name,
  from,
  description,
}: {
  code: string;
  name: string;
  from: string;
  description: string;
}) {
  return (
    <div className="p-5 rounded-xl border border-neutral-200 bg-white hover:border-primary-300 hover:shadow-sm transition-all">
      <div className="flex items-center gap-3 mb-3">
        <span className="px-3 py-1 bg-primary-100 text-primary-700 text-sm font-bold rounded-full">
          {code}
        </span>
        <span className="font-semibold text-neutral-900 text-sm">{name}</span>
      </div>
      <p className="text-xs text-neutral-500 mb-1">Sent by: {from}</p>
      <p className="text-sm text-neutral-600 leading-relaxed">{description}</p>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-linear-to-br from-neutral-50 via-primary-50 to-secondary-50">
      {/* Hero Section */}
      <Container>
        <section className="py-12 md:py-20 px-4">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-100 text-primary-700 text-xs md:text-sm font-medium animate-fade-in">
              <span>🇨🇦</span>
              Canadian taxes, made simple
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-bold text-neutral-900 text-balance animate-slide-up">
              Understand your taxes.
              <span className="text-primary-600"> File with confidence.</span>
            </h1>

            <p
              className="text-base md:text-lg lg:text-xl text-neutral-600 mb-4 max-w-2xl mx-auto animate-slide-up"
              style={{ animationDelay: '0.1s' }}
            >
              Finance Agent helps Ontario residents make sense of the Canadian tax system — learn
              which tax slips you need, add your financial entries manually or with instant AI slip
              prefill, and see a clear breakdown of what you owe or get back.
            </p>

            <p
              className="text-xs md:text-sm text-neutral-500 mb-6 md:mb-8 max-w-xl mx-auto animate-slide-up"
              style={{ animationDelay: '0.15s' }}
            >
              New to Canada or filing for years — no accounting background required. Ask questions
              in plain English anytime.
            </p>

            <div
              className="flex flex-col sm:flex-row items-center justify-center gap-3 md:gap-4 animate-slide-up"
              style={{ animationDelay: '0.2s' }}
            >
              <Link href={SIGNUP_ROUTE}>
                <Button size="lg" className="gap-2 w-full sm:w-auto">
                  Get started free <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <Link href={LOGIN_ROUTE}>
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  Sign in
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* What you can do */}
        <section className="py-12 md:py-20 px-4 bg-white">
          <div className="text-center mb-8 md:mb-14">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-neutral-900 mb-3 md:mb-4">
              Everything you need in one place
            </h2>
            <p className="text-base md:text-lg text-neutral-600 max-w-2xl mx-auto px-2">
              From understanding what taxes are to seeing your final number — we guide you through
              every step.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            <Link href={GUIDE_ROUTE} className="group block">
              <div className="card-hover p-6 rounded-xl border border-neutral-200 bg-white h-full group-hover:border-primary-300 transition-colors">
                <div className="mb-4">
                  <BookOpen className="w-8 h-8 text-primary-600" />
                </div>
                <h3 className="text-base md:text-lg font-semibold text-neutral-900 mb-2 group-hover:text-primary-700">
                  Learn the basics
                </h3>
                <p className="text-sm text-neutral-600">
                  Understand how Canadian taxes work, what Ontario residents owe, and key deadlines
                  — explained in plain language.
                </p>
                <p className="mt-3 text-xs font-medium text-primary-600 flex items-center gap-1">
                  Read the tax slip guide <ArrowRight className="w-3.5 h-3.5" />
                </p>
              </div>
            </Link>
            <CapabilityCard
              icon={<FileText className="w-8 h-8 text-secondary-600" />}
              title="Add slips & entries"
              description="Enter your T4, T3, T5, T4A, T2202, RRSP, or FHSA manually — or upload a slip to prefill the form with AI."
            />
            <CapabilityCard
              icon={<Eye className="w-8 h-8 text-accent-600" />}
              title="Track your financial entries"
              description="Keep income, deductions, credits, and tax paid organized in one clear ledger — you confirm every number."
            />
            <CapabilityCard
              icon={<BarChart3 className="w-8 h-8 text-primary-600" />}
              title="See your tax picture"
              description="Get a clear, visual breakdown of your federal & provincial brackets, deductions, credits, and final refund or balance owing."
            />
          </div>
        </section>

        {/* Supported tax slips */}
        <section className="py-12 md:py-20 px-4 bg-neutral-50">
          <div className="text-center mb-8 md:mb-14">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-neutral-900 mb-3 md:mb-4">
              Common tax slips, handled
            </h2>
            <p className="text-base md:text-lg text-neutral-600 max-w-2xl mx-auto px-2">
              Not sure which tax slips you need? Here are the most common ones for new residents and
              what they mean.{' '}
              <Link href={GUIDE_ROUTE} className="text-primary-600 hover:underline font-medium">
                Read the full tax slip guide →
              </Link>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 max-w-5xl mx-auto">
            <SlipCard
              code="T4"
              name="Employment income"
              from="Your employer"
              description="Shows how much you earned from a job, CPP/EI contributions, and how much tax was withheld throughout the year."
            />
            <SlipCard
              code="T4A"
              name="Other & freelance income"
              from="Clients, schools, or the government"
              description="Covers freelance and contract payments, scholarships, bursaries, and certain pension or annuity payments."
            />
            <SlipCard
              code="T5"
              name="Investment income"
              from="Your bank or broker"
              description="Reports interest earned on savings accounts, dividends from Canadian stocks, and foreign investment income."
            />
            <SlipCard
              code="T3"
              name="Trust & ETF distributions"
              from="Mutual funds, ETFs, or trusts"
              description="Covers capital gains, dividends, and other distributions from mutual funds, ETFs, or trusts. Can arrive as late as March 31."
            />
            <SlipCard
              code="T2202"
              name="Tuition & enrolment"
              from="Your school or university"
              description="Certifies eligible tuition paid and months enrolled. Required to claim the tuition tax credit — especially relevant for students."
            />
            <SlipCard
              code="RRSP / FHSA"
              name="Registered savings contributions"
              from="Your bank or investment platform"
              description="RRSP contribution receipts and T4FHSA statements directly reduce your taxable income and can increase your tax refund."
            />
          </div>

          <p className="text-center text-xs md:text-sm text-neutral-500 mt-6 md:mt-8 px-4">
            Not sure which slips apply to you?{' '}
            <Link href={SIGNUP_ROUTE} className="text-primary-600 hover:underline font-medium">
              Sign up and ask our Tax Assistant
            </Link>{' '}
            or{' '}
            <Link href={GUIDE_ROUTE} className="text-primary-600 hover:underline font-medium">
              browse the tax slip guide
            </Link>
            .
          </p>
        </section>

        {/* How it works */}
        <section className="py-12 md:py-20 px-4 bg-white" id="how-it-works">
          <div className="text-center mb-10 md:mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-neutral-900 mb-3 md:mb-4">
              How it works
            </h2>
            <p className="text-base md:text-lg text-neutral-600 max-w-2xl mx-auto px-2">
              From your first question to a complete tax summary — four simple steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8 max-w-5xl mx-auto">
            <Step
              number="1"
              title="Tell us about yourself"
              description="Select your province and income sources. We'll tell you which tax slips you likely need."
            />
            <Step
              number="2"
              title="Add your slips or entries"
              description="Enter your slip boxes directly or upload a slip for instant AI prefill — plus manual entries for freelance expenses and more."
            />
            <Step
              number="3"
              title="Confirm your entries"
              description="Review and adjust every entry before it's saved to your ledger. You stay in complete control."
            />
            <Step
              number="4"
              title="See your tax summary"
              description="Get a clear visual breakdown of your tax brackets, credits, and what you owe or get back."
            />
          </div>
        </section>

        {/* Ask the assistant */}
        <section className="py-12 md:py-20 px-4 bg-neutral-50">
          <div className="max-w-4xl mx-auto">
            <div className="rounded-2xl bg-linear-to-br from-primary-600 to-primary-700 p-6 md:p-10 text-center text-white">
              <div className="w-12 md:w-14 h-12 md:h-14 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-4 md:mb-5">
                <MessageCircle className="w-6 md:w-7 h-6 md:h-7 text-white" />
              </div>
              <h2 className="text-2xl md:text-3xl font-display font-bold mb-3 md:mb-4">
                Have questions? Just ask.
              </h2>
              <p className="text-sm md:text-lg text-primary-100 mb-4 md:mb-6 max-w-xl mx-auto">
                Our Tax Assistant answers questions in plain English — no forms, no jargon. Ask
                anything from "what is a T4?" to "do I need to file if I arrived in October?".
              </p>
              <div className="flex flex-wrap justify-center gap-2 mb-6 md:mb-8">
                {[
                  'What slips do I need as a new resident?',
                  'What is the filing deadline?',
                  'Do I owe tax if I arrived mid-year?',
                  'What is the difference between T4 and T5?',
                ].map(q => (
                  <span
                    key={q}
                    className="px-2 md:px-3 py-1 md:py-1.5 bg-white/15 rounded-full text-xs md:text-sm text-white/90 border border-white/20"
                  >
                    {q}
                  </span>
                ))}
              </div>
              <Link href={SIGNUP_ROUTE}>
                <Button size="lg" variant="secondary" className="gap-2">
                  <Sparkles className="w-5 h-5" />
                  Try the Tax Assistant
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Trust signals — security as context, not headline */}
        <section className="py-12 md:py-16 px-4 bg-white border-t border-neutral-100">
          <div className="max-w-4xl mx-auto">
            <p className="text-center text-xs md:text-sm font-semibold text-neutral-500 uppercase tracking-wider mb-6 md:mb-8">
              Your data is handled securely
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6 text-center">
              <div className="flex flex-col items-center gap-2">
                <Shield className="w-6 h-6 text-primary-500" />
                <p className="text-sm font-medium text-neutral-700">Encrypted during processing</p>
                <p className="text-xs text-neutral-500">
                  Uploaded slips are encrypted with their own key while extracting
                </p>
              </div>
              <div className="flex flex-col items-center gap-2">
                <CheckCircle className="w-6 h-6 text-secondary-500" />
                <p className="text-sm font-medium text-neutral-700">You review before saving</p>
                <p className="text-xs text-neutral-500">
                  AI-prefilled values are always confirmed by you before saving
                </p>
              </div>
              <div className="flex flex-col items-center gap-2">
                <FileText className="w-6 h-6 text-accent-500" />
                <p className="text-sm font-medium text-neutral-700">Auto-purged after prefill</p>
                <p className="text-xs text-neutral-500">
                  Slip files are used only to prefill your form and purged automatically
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-12 md:py-20 px-4 bg-neutral-50">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-neutral-900 mb-3 md:mb-4">
              Ready to understand your taxes?
            </h2>
            <p className="text-base md:text-lg text-neutral-600 mb-6 md:mb-8 px-2">
              Join other newcomers using Finance Agent to take the mystery out of filing in Canada.
            </p>
            <Link href={SIGNUP_ROUTE}>
              <Button size="lg" className="gap-2">
                Get started free <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
            <p className="text-xs md:text-sm text-neutral-500 mt-3 md:mt-4">
              Already have an account?{' '}
              <Link href={LOGIN_ROUTE} className="text-primary-600 hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-neutral-200 bg-white py-8 md:py-12 px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <LogoWithText />
            <p className="text-xs md:text-sm text-neutral-500">
              © 2026 Finance Agent. All rights reserved.
            </p>
          </div>
        </footer>
      </Container>
    </div>
  );
}
