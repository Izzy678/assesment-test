import { Test, TestingModule } from "@nestjs/testing";
import { TransactionService } from "../service/transaction.service";
import { TransactionController } from "./transaction.controller";
import { SupportedCurrencyEnum, TransactionChannelEnum } from "../enum/transaction.enum";
import { randomUUID } from "crypto";
import { NotFoundException } from "@nestjs/common";



describe('TransactionController', () => {
  let transactionController: TransactionController;
  let transactionService: TransactionService;

  const mockTransactionService = {
    createTransaction: jest.fn().mockImplementation(async (dto) => ({
      id: randomUUID(),
      ...dto,
      flagged: false,
      flagLabels: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    })),
    getTransaction: jest.fn().mockImplementation(async (id) => {
      if (id === '123') {
        return {
          id,
          accountId: '123',
          amountKobo: 1000,
          currency: SupportedCurrencyEnum.NGN,
          channel: TransactionChannelEnum.WEB,
          flagged: false,
          flagLabels: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      }
      throw new NotFoundException('Transaction not found');
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TransactionController],
      providers: [TransactionService],
    }).overrideProvider(TransactionService).useValue(mockTransactionService).compile();

    transactionController = module.get<TransactionController>(TransactionController);
    transactionService = module.get<TransactionService>(TransactionService);

    transactionController = module.get<TransactionController>(TransactionController);
    transactionService = module.get<TransactionService>(TransactionService);
  });


  it('should be defined', () => {
    expect(transactionController).toBeDefined();
    expect(transactionService).toBeDefined();
  });

  it('it should return the created transaction', async () => {
    const occurredAt = new Date();
    await expect(
      transactionController.createTransaction({
        accountId: '123',
        amountKobo: 1000,
        currency: SupportedCurrencyEnum.NGN,
        channel: TransactionChannelEnum.WEB,
        occurredAt,
      }),
    ).resolves.toEqual({
      id: expect.any(String),
      accountId: '123',
      amountKobo: 1000,
      currency: SupportedCurrencyEnum.NGN,
      channel: TransactionChannelEnum.WEB,
      occurredAt,
      flagged: false,
      flagLabels: [],
      createdAt: expect.any(Date),
      updatedAt: expect.any(Date),
    });
  })

  it('it should return the transaction', async () => {
    const id = '123';

    await expect(
      transactionController.getTransaction(id),
    ).resolves.toEqual({
      id,
      accountId: '123',
      amountKobo: 1000,
      currency: SupportedCurrencyEnum.NGN,
      channel: TransactionChannelEnum.WEB,
      flagged: false,
      flagLabels: [],
      createdAt: expect.any(Date),
      updatedAt: expect.any(Date),
    });
  })

  it('it should return 404 if the transaction is not found', async () => {
    const id = '456';
    await expect(
      transactionController.getTransaction(id),
    ).rejects.toThrow(NotFoundException);
  })
});
