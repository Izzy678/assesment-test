import { Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import { TransactionService } from "../service/transaction.service";
import type { CreateTransactionDto, ListTransactionsQuery } from "../dto/transaction.dto";
import { ObjectValidationPipe, StringValidationPipe } from "../../pipe/validation.pipe";
import { createTransactionSchema, listTransactionsQuerySchema } from "../validation/transaction.validation";
import * as Joi from 'joi';

@Controller('transactions')
export class TransactionController {
    constructor(private readonly transactionService: TransactionService) { }


    @Get()
    listTransactions(
        @Query(new ObjectValidationPipe(listTransactionsQuerySchema))
        query: ListTransactionsQuery,
    ) {
        return this.transactionService.listTransactions(query);
    }

    @Post()
    createTransaction(@Body(new ObjectValidationPipe(createTransactionSchema)) createTransactionDto: CreateTransactionDto) {
        return this.transactionService.createTransaction(createTransactionDto);
    }

    @Get(':id')
    getTransaction(@Param('id', new StringValidationPipe(Joi.string().uuid().required())) id: string) {
        return this.transactionService.getTransaction(id);
    }

    @Post('evaluate')
    evaluateTransaction(@Body(new ObjectValidationPipe(createTransactionSchema)) createTransactionDto: CreateTransactionDto) {
        return this.transactionService.evaluateTransaction(createTransactionDto);
    }
}