import * as Joi from 'joi';
import { SupportedCurrencyEnum } from '../enum/currency.enum';
import { TransactionChannelEnum } from '../enum/transaction.enum';

export const TRANSACTION_MAX_MS = 60000;

function requiredUtcIsoOccurredAt() {
    return Joi.string()
        .trim()
        .required()
        .custom((raw, helpers) => {
            if (!raw.endsWith('Z')) {
                return helpers.message({
                    custom: 'occurredAt must be UTC ISO 8601 (must end with Z)',
                });
            }
            const t = Date.parse(raw);
            if (Number.isNaN(t)) {
                return helpers.message({
                    custom: 'occurredAt must be a valid UTC ISO 8601 timestamp',
                });
            }
            if (t > Date.now() + TRANSACTION_MAX_MS) {
                return helpers.message({
                    custom: 'occurredAt must not be more than 60 seconds in the future',
                });
            }
            return new Date(t);
        });
}


export const createTransactionSchema = Joi.object({
    accountId: Joi.string().required(),
    amountKobo: Joi.number().min(0).required(),
    currency: Joi.string()
        .trim()
        .uppercase()
        .valid(...Object.values(SupportedCurrencyEnum))
        .required()
        .messages({
            'any.only': `currency must be one of: ${Object.values(SupportedCurrencyEnum).join(', ')}`,
        }),
    channel: Joi.string().valid(...Object.values(TransactionChannelEnum)).required(),
    occurredAt: requiredUtcIsoOccurredAt(),
});

export const listTransactionsQuerySchema = Joi.object({
    account_id: Joi.string().trim().max(512).optional().allow(''),
    flagged: Joi.string().trim().valid('true', 'false').optional().allow(''),
    from: Joi.date().optional(),
    to: Joi.date().optional(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
});