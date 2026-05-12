import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { randomUUID } from 'crypto';
import { AppModule } from '../src/app.module';


describe('Transaction Evaluate (e2e)', () => {
  let app: INestApplication;

  jest.setTimeout(60_000);

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('POST /transactions/evaluate flags LARGE_AMOUNT when above threshold', async () => {
    const body = {
      accountId: randomUUID(),
      amountKobo: 500000001,
      currency: 'NGN',
      channel: 'web',
      occurredAt: new Date().toISOString(),
    };

    const res = await request(app.getHttpServer())
      .post('/transactions/evaluate')
      .send(body)
      .expect(201);

    expect(res.body).toEqual([
      {
        id: 'LARGE_AMOUNT',
        fired: true,
        reason: 'The transaction amount is greater than the configured threshold',
      },
    ]);
  });
});
