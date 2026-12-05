import {
  Field,
  Float,
  ID,
  InputType,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { Paginated } from '../../common/models';

export enum FinancialType {
  income = 'income',
  deduction = 'deduction',
  credit = 'credit',
  taxPaid = 'tax_paid',
}

registerEnumType(FinancialType, { name: 'FinancialType' });

export enum TaxSlipType {
  T4 = 'T4',
  T3 = 'T3',
  T5 = 'T5',
  T4A = 'T4A',
  T2202 = 'T2202',
  RRSP = 'RRSP',
  T4FHSA = 'T4FHSA',
}

registerEnumType(TaxSlipType, { name: 'TaxSlipType' });

export enum FinancialEntrySortField {
  createdAt = 'createdAt',
  date = 'date',
  amount = 'amount',
  category = 'category',
}

registerEnumType(FinancialEntrySortField, { name: 'FinancialEntrySortField' });

export enum SortDirection {
  asc = 'asc',
  desc = 'desc',
}

registerEnumType(SortDirection, { name: 'SortDirection' });

@InputType()
export class FinancialEntrySortInput {
  @Field(() => FinancialEntrySortField, {
    defaultValue: FinancialEntrySortField.createdAt,
  })
  field: FinancialEntrySortField = FinancialEntrySortField.createdAt;

  @Field(() => SortDirection, { defaultValue: SortDirection.desc })
  direction: SortDirection = SortDirection.desc;
}

@ObjectType()
export class FinancialEntrySlip {
  @Field(() => ID)
  id: string;

  @Field(() => TaxSlipType)
  type: TaxSlipType;

  @Field()
  employerName: string;

  @Field()
  taxYear: string;

  @Field()
  slipDate: Date;

  @Field({ nullable: true })
  sourceDocumentId?: string;
}

@ObjectType()
export class FinancialEntry {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  entityId: string;

  @Field(() => FinancialType)
  type: FinancialType;

  @Field()
  category: string; // e.g., 'employment_salary'

  @Field(() => Float)
  amount: number;

  @Field()
  currency: string;

  @Field()
  date: Date;

  @Field()
  taxYear: string;

  @Field({ nullable: true })
  slipId?: string;

  @Field({ nullable: true })
  source?: string;

  @Field(() => FinancialEntrySlip, { nullable: true })
  slip?: FinancialEntrySlip;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

@InputType()
export class CreateFinancialEntryInput {
  @Field(() => String)
  entityId: string;

  @Field(() => FinancialType)
  type: FinancialType;

  @Field()
  category: string;

  @Field(() => Float)
  amount: number;

  @Field({ defaultValue: 'CAD' })
  currency: string;

  @Field()
  date: Date;

  @Field()
  taxYear: string;

  @Field({ nullable: true })
  slipId?: string;

  @Field({ nullable: true })
  source?: string;
}

@InputType()
export class CreateFinancialSlipEntryInput {
  @Field(() => FinancialType)
  type: FinancialType;

  @Field()
  category: string;

  @Field(() => Float)
  amount: number;

  @Field({ defaultValue: 'CAD' })
  currency: string;
}

@InputType()
export class CreateFinancialSlipInput {
  @Field(() => String)
  entityId: string;

  @Field(() => TaxSlipType)
  type: TaxSlipType;

  @Field()
  employerName: string;

  @Field()
  taxYear: string;

  @Field()
  slipDate: Date;

  @Field({ nullable: true })
  sourceDocumentId?: string;

  @Field(() => [CreateFinancialSlipEntryInput])
  entries: CreateFinancialSlipEntryInput[];
}

@ObjectType()
export class FinancialSlip {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  entityId: string;

  @Field(() => TaxSlipType)
  type: TaxSlipType;

  @Field()
  employerName: string;

  @Field()
  taxYear: string;

  @Field()
  slipDate: Date;

  @Field({ nullable: true })
  sourceDocumentId?: string;

  @Field(() => [FinancialEntry])
  entries: FinancialEntry[];

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

@InputType()
export class ExtractFinancialEntryInput {
  @Field()
  documentId: string;
}

@ObjectType()
export class ExtractedFinancialEntry {
  @Field({ nullable: true })
  date?: string;

  @Field(() => Float, { nullable: true })
  amount?: number;

  @Field({ nullable: true })
  currency?: string;

  @Field({ nullable: true })
  category?: string;

  @Field({ nullable: true })
  description?: string;

  @Field({ nullable: true })
  taxYear?: string;

  @Field(() => FinancialType, { nullable: true })
  type?: FinancialType;
}

@ObjectType()
export class PaginatedFinancialEntry extends Paginated(FinancialEntry) {}
