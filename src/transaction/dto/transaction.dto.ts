import type { SupportedCurrencyEnum } from "../enum/currency.enum";
import type { TransactionChannelEnum } from "../enum/transaction.enum";
import type { TransactionEntity } from "../entity/transaction.entity";

export interface CreateTransactionDto {
    accountId: string;
    amountKobo: number;
    currency: SupportedCurrencyEnum;
    channel: TransactionChannelEnum;
    occurredAt: Date;
}

/** Query shape after `listTransactionsQuerySchema` validation (defaults applied). */
export interface ListTransactionsQuery {
    account_id?: string;
    flagged?: boolean;
    from?: Date;
    to?: Date;
    page: number;
    limit: number;
}

export interface ListTransactionsResult {
    items: TransactionEntity[];
    total: number;
    page: number;
    limit: number;
}