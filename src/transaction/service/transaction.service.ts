import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { TransactionEntity } from "../entity/transaction.entity";
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import type {
    CreateTransactionDto,
    ListTransactionsQuery,
    ListTransactionsResult,
} from "../dto/transaction.dto";
import { buildScreeningRuleDetails } from "../function/transaction.function";

const HIGH_VELOCITY_WINDOW_MS = 10 * 60 * 1000;
const HIGH_VELOCITY_MIN_EXISTING_IN_WINDOW = 5;


@Injectable()
export class TransactionService {
    constructor(
        @InjectRepository(TransactionEntity)
        private readonly txRepo: Repository<TransactionEntity>,
        private readonly configService: ConfigService,
    ) { }

    async createTransaction(createTransactionDto: CreateTransactionDto) {
        const velocity = await this.evaluateHighVelocity(
            createTransactionDto.accountId,
            createTransactionDto.occurredAt,
        );
        const largeAmount = this.evaluateLargeAmount(createTransactionDto.amountKobo);
        const offHours = this.evaluateOffHours(createTransactionDto.occurredAt);
        const flagged = velocity.flagged || largeAmount.flagged || offHours.flagged;
        const flagLabels = [
            ...new Set([
                ...velocity.flagLabels,
                ...largeAmount.flagLabels,
                ...offHours.flagLabels,
            ]),
        ];
        const transaction = this.txRepo.create({
            ...createTransactionDto,
            flagged,
            flagLabels,
        });
        return this.txRepo.save(transaction);
    }


    async evaluateTransaction(createTransactionDto: CreateTransactionDto) {
        const velocity = await this.evaluateHighVelocity(
            createTransactionDto.accountId,
            createTransactionDto.occurredAt,
        );
        const largeAmount = this.evaluateLargeAmount(createTransactionDto.amountKobo);
        const offHours = this.evaluateOffHours(createTransactionDto.occurredAt);
        return buildScreeningRuleDetails({
            largeAmount: { flagged: largeAmount.flagged },
            velocity: { flagged: velocity.flagged },
            offHours: { flagged: offHours.flagged },
        });
    }


    async getTransaction(id: string): Promise<TransactionEntity> {
        const transaction = await this.txRepo.findOneBy({ id });
        if (!transaction) {
            throw new NotFoundException('Transaction not found');
        }
        return transaction;
    }

    async listTransactions(query: ListTransactionsQuery): Promise<ListTransactionsResult> {
        const from = query.from != null ? new Date(query.from) : undefined;
        const to = query.to != null ? new Date(query.to) : undefined;
        if (from && to && from.getTime() > to.getTime()) {
            throw new BadRequestException('"from" must be before or equal to "to"');
        }

        const qb = this.txRepo.createQueryBuilder('t');

        if (query.account_id?.length) {
            qb.andWhere('t.accountId = :accountId', { accountId: query.account_id });
        }

        const flagged = query.flagged;
        if (flagged !== undefined) {
            qb.andWhere('t.flagged = :flagged', { flagged });
        }

        if (from) {
            qb.andWhere('t.occurredAt >= :from', { from });
        }
        if (to) {
            qb.andWhere('t.occurredAt <= :to', { to });
        }

        qb.orderBy('t.occurredAt', 'DESC').addOrderBy('t.id', 'DESC');

        const page = query.page;
        const limit = query.limit;
        qb.skip((page - 1) * limit).take(limit);

        const [items, total] = await qb.getManyAndCount();

        return { items, total, page, limit };
    }

    private async evaluateHighVelocity(
        accountId: string,
        occurredAt: Date,
    ): Promise<{ flagged: boolean; flagLabels: string[] }> {
        const windowStart = new Date(occurredAt.getTime() - HIGH_VELOCITY_WINDOW_MS);
        const existingInWindow = await this.txRepo.count({
            where: {
                accountId,
                occurredAt: Between(windowStart, occurredAt),
            },
        });

        if (existingInWindow >= HIGH_VELOCITY_MIN_EXISTING_IN_WINDOW) {
            return { flagged: true, flagLabels: ['HIGH_VELOCITY'] };
        }
        return { flagged: false, flagLabels: [] };
    }

    private evaluateLargeAmount(amountKobo: number): { flagged: boolean; flagLabels: string[] } {
        const raw = this.configService.get<string>('LARGE_AMOUNT_THRESHOLD_KOBO');
        const thresholdKobo = Number(String(raw ?? '').trim());
        if (amountKobo > thresholdKobo) {
            return { flagged: true, flagLabels: ['LARGE_AMOUNT'] };
        }
        return { flagged: false, flagLabels: [] };
    }

    private evaluateOffHours(occurredAt: Date) {
        const localDate = new Date(
            occurredAt.toLocaleString('en-US', {
                timeZone: 'Africa/Lagos',
            }),
        );

        const day = localDate.getDay(); // 0 = Sunday
        const hour = localDate.getHours();

        const isWeekday = day >= 1 && day <= 5;
        const isOffHours = hour >= 23 || hour < 5;

        if (isWeekday && isOffHours) {
            return {
                flagged: true,
                flagLabels: ['OFF_HOURS'],
            };
        }

        return {
            flagged: false,
            flagLabels: [],
        };
    }
}

