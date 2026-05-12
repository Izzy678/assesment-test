import { Test, TestingModule } from "@nestjs/testing";
import { TransactionService } from "./transaction.service";
import { TransactionEntity } from "../entity/transaction.entity";
import { getRepositoryToken } from "@nestjs/typeorm";
import { ConfigService } from "@nestjs/config";
import { SupportedCurrencyEnum, TransactionChannelEnum } from "../enum/transaction.enum";
import { randomUUID } from "crypto";

describe('TransactionService', () => {
  let transactionService: TransactionService;

  const mockConfigService = {
    get: jest.fn((key: string) =>
      key === 'LARGE_AMOUNT_THRESHOLD_KOBO' ? 500000000 : undefined,
    ),
  };

  const mockTransactionRepository = {
    create: jest.fn().mockImplementation((dto) => ({
      id: randomUUID(),
      ...dto,
      createdAt: new Date(),
      updatedAt: new Date(),
    })),
    count: jest.fn(),
    save: jest.fn().mockImplementation(async (transaction) => Promise.resolve(transaction)),
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionService,
        { provide: ConfigService, useValue: mockConfigService },
        {
          provide: getRepositoryToken(TransactionEntity),
          useValue: mockTransactionRepository,
        },
      ],
    }).compile();

    transactionService = module.get<TransactionService>(TransactionService);

    mockTransactionRepository.count.mockReset();
    mockTransactionRepository.count.mockResolvedValue(0);
  });

  it('should be defined', () => {
    expect(transactionService).toBeDefined();
  });

  it('should create a transaction', async () => {
    let occurredAt = new Date();
    const transaction = await transactionService.createTransaction({
      accountId: '123',
      amountKobo: 1000,
      currency: SupportedCurrencyEnum.NGN,
      channel: TransactionChannelEnum.WEB,
      occurredAt: occurredAt,
    });
    expect(transaction).toEqual({
        id: expect.any(String),
        accountId: '123',
        amountKobo: 1000,
        currency: SupportedCurrencyEnum.NGN,
        channel: TransactionChannelEnum.WEB,
        flagged: false,
        flagLabels: [],
        occurredAt: occurredAt,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
    });
  });

  it('should flag for large amount', async () => {
    const transaction = await transactionService.createTransaction({
      accountId: '123',
      amountKobo: 5000000000,
      currency: SupportedCurrencyEnum.NGN,
      channel: TransactionChannelEnum.WEB,
      occurredAt: new Date(),
    });
    expect(transaction.flagged).toBe(true);
  });

  it('should flag for off hours', async () => {
    // Tuesday 2026-05-12, 02:00 UTC = 03:00 Lagos → hour 3 < 5 (weekday off-hours)
    const transaction = await transactionService.createTransaction({
      accountId: '123',
      amountKobo: 1000,
      currency: SupportedCurrencyEnum.NGN,
      channel: TransactionChannelEnum.WEB,
      occurredAt: new Date('2026-05-12T02:00:00.000Z'),
    });
    expect(transaction.flagged).toBe(true);
    expect(transaction.flagLabels).toContain('OFF_HOURS');
  });

  it('should flag for high velocity when existing count in window is at threshold', async () => {
    mockTransactionRepository.count.mockResolvedValueOnce(5);
    const occurredAt = new Date('2026-05-12T11:00:00.000Z'); // Tue 12:00 Lagos — not off-hours
    const transaction = await transactionService.createTransaction({
      accountId: '123',
      amountKobo: 1000,
      currency: SupportedCurrencyEnum.NGN,
      channel: TransactionChannelEnum.WEB,
      occurredAt,
    });
    expect(transaction.flagged).toBe(true);
    expect(transaction.flagLabels).toContain('HIGH_VELOCITY');
  });

  it('should not flag for high velocity when count is just below threshold', async () => {
    mockTransactionRepository.count.mockResolvedValueOnce(4);
    const occurredAt = new Date('2026-05-12T11:00:00.000Z');
    const transaction = await transactionService.createTransaction({
      accountId: '123',
      amountKobo: 1000,
      currency: SupportedCurrencyEnum.NGN,
      channel: TransactionChannelEnum.WEB,
      occurredAt,
    });
    expect(transaction.flagged).toBe(false);
    expect(transaction.flagLabels).not.toContain('HIGH_VELOCITY');
  });


  it('should not flag for off hours when time is 22:59 WAT', async ()=> {
    // 21:59 UTC = 22:59 Lagos (UTC+1); hour 22 is not off-hours (23+ or <5)
    const transaction = await transactionService.createTransaction({
      accountId: '123',
      amountKobo: 1000,
      currency: SupportedCurrencyEnum.NGN,
      channel: TransactionChannelEnum.WEB,
      occurredAt: new Date('2026-05-12T21:59:00.000Z'),
    });
    expect(transaction.flagged).toBe(false);
    expect(transaction.flagLabels).not.toContain('OFF_HOURS');
  });

  it('should flag for off hours when time is 23:00 WAT on a weekday', async ()=> {
    // 22:00 UTC = 23:00 Lagos on Tue 2026-05-12
    const transaction = await transactionService.createTransaction({
      accountId: '123',
      amountKobo: 1000,
      currency: SupportedCurrencyEnum.NGN,
      channel: TransactionChannelEnum.WEB,
      occurredAt: new Date('2026-05-12T22:00:00.000Z'),
    });
    expect(transaction.flagged).toBe(true);
    expect(transaction.flagLabels).toContain('OFF_HOURS');
  });

  it('should not flag for off hours when time is 23:00 WAT on a weekend', async ()=> {
    // Sun 2026-05-17 23:00 Lagos = 22:00 UTC same calendar day in Lagos
    const transaction = await transactionService.createTransaction({
      accountId: '123',
      amountKobo: 1000,
      currency: SupportedCurrencyEnum.NGN,
      channel: TransactionChannelEnum.WEB,
      occurredAt: new Date('2026-05-17T22:00:00.000Z'),
    });
    expect(transaction.flagged).toBe(false);
    expect(transaction.flagLabels).not.toContain('OFF_HOURS');
  });

  it('should not flag for large amount', async()=> {
    const transaction = await transactionService.createTransaction({
      accountId: '123',
      amountKobo: 499999999,
      currency: SupportedCurrencyEnum.NGN,
      channel: TransactionChannelEnum.WEB,
      occurredAt: new Date('2026-05-12T9:00:00.000Z'),
    });
    expect(transaction.flagged).toBe(false);
    expect(transaction.flagLabels).not.toContain('LARGE_AMOUNT');
  })

  it('should not flag for large amount', async()=> {
    const transaction = await transactionService.createTransaction({
      accountId: '123',
      amountKobo: 500000000,
      currency: SupportedCurrencyEnum.NGN,
      channel: TransactionChannelEnum.WEB,
      occurredAt: new Date('2026-05-12T9:00:00.000Z'),
    });
    expect(transaction.flagged).toBe(false);
    expect(transaction.flagLabels).not.toContain('LARGE_AMOUNT');
    
  })

  it('should flag for large amount', async()=> {
    const transaction = await transactionService.createTransaction({
      accountId: '123',
      amountKobo: 500000001,
      currency: SupportedCurrencyEnum.NGN,
      channel: TransactionChannelEnum.WEB,
      occurredAt: new Date('2026-05-12T9:00:00.000Z'),
    });
    expect(transaction.flagged).toBe(true);
    expect(transaction.flagLabels).toContain('LARGE_AMOUNT');
    
  })
});