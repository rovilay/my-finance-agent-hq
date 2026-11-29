import { Mutation, Resolver, Query, Args, ID } from '@nestjs/graphql';
import { FinancialEntryService } from './financial-entry.service';
import {
  CreateFinancialEntryInput,
  CreateFinancialSlipInput,
  FinancialEntry,
  FinancialEntrySortInput,
  FinancialSlip,
  PaginatedFinancialEntry,
  ExtractFinancialEntryInput,
  ExtractedFinancialEntry,
} from './models/financial-entry.model';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  createFinancialEntrySchema,
  createFinancialSlipSchema,
} from '@hq/validation-schema';
import { UseGuards } from '@nestjs/common';
import { GqlAuthGuard } from '../auth/guards/gql-auth.guard';
import { PaginationInput } from '../common/models';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../auth/models/user.model';

@Resolver()
@UseGuards(GqlAuthGuard)
export class FinancialEntryResolver {
  constructor(private readonly financialEntryService: FinancialEntryService) {}

  @Mutation(() => FinancialEntry)
  async addFinancialEntry(
    @CurrentUser() user: User,
    @Args('input', new ZodValidationPipe(createFinancialEntrySchema))
    input: CreateFinancialEntryInput,
  ) {
    return this.financialEntryService.create(input, user.id);
  }

  @Mutation(() => FinancialSlip)
  async createFinancialSlip(
    @CurrentUser() user: User,
    @Args('input', new ZodValidationPipe(createFinancialSlipSchema))
    input: CreateFinancialSlipInput,
  ): Promise<FinancialSlip> {
    return this.financialEntryService.createSlip(input, user.id);
  }

  @Mutation(() => Boolean)
  async deleteFinancialEntry(
    @CurrentUser() user: User,
    @Args('id', { type: () => ID }) id: string,
  ): Promise<boolean> {
    return this.financialEntryService.delete(id, user.id);
  }

  @Query(() => PaginatedFinancialEntry, { name: 'financialEntries' })
  async ledger(
    @Args('entityId', { type: () => ID }) entityId: string,
    @Args('taxYear', { nullable: true }) taxYear?: string,
    @Args('pagination', { type: () => PaginationInput, nullable: true })
    paginationArgs?: PaginationInput,
    @Args('sort', { type: () => FinancialEntrySortInput, nullable: true })
    sort?: FinancialEntrySortInput,
  ): Promise<PaginatedFinancialEntry> {
    return this.financialEntryService.findByEntityPaginated(
      entityId,
      taxYear,
      paginationArgs,
      sort,
    );
  }

  @Query(() => FinancialEntry, { name: 'financialEntry' })
  async getFinancialEntry(
    @CurrentUser() user: User,
    @Args('id', { type: () => ID }) id: string,
  ): Promise<FinancialEntry> {
    return this.financialEntryService.findById(id, user.id);
  }

  @Mutation(() => ExtractedFinancialEntry)
  async extractFinancialEntry(
    @CurrentUser() user: User,
    @Args('input') input: ExtractFinancialEntryInput,
  ): Promise<ExtractedFinancialEntry> {
    return this.financialEntryService.extractFromDocument(
      input.documentId,
      user.id,
    );
  }
}
