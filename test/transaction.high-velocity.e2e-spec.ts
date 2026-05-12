import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { randomUUID } from 'crypto';
import { AppModule } from '../src/app.module';
import { TransactionEntity } from '../src/transaction/entity/transaction.entity';


describe('Transaction HIGH_VELOCITY (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  jest.setTimeout(60_000);

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    dataSource = app.get(DataSource);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('POST sixth transaction is flagged HIGH_VELOCITY; GET returns same flags', async () => {
    const accountId = randomUUID();
    // Joi allows at most ~60s in the future; use "now" so all six shares one 10-minute window.
    const occurredAt = new Date().toISOString();
    const body = {
      accountId,
      amountKobo: 1000,
      currency: 'NGN',
      channel: 'web',
      occurredAt,
    };

    try {
      for (let i = 0; i < 5; i++) {
        const res = await request(app.getHttpServer())
          .post('/transactions')
          .send(body)
          .expect(201);
        expect(res.body.flagged).toBe(false);
      }

      const sixth = await request(app.getHttpServer())
        .post('/transactions')
        .send(body)
        .expect(201);

      expect(sixth.body.flagged).toBe(true);
      expect(sixth.body.flagLabels).toContain('HIGH_VELOCITY');

      const id = sixth.body.id as string;

      const got = await request(app.getHttpServer())
        .get(`/transactions/${id}`)
        .expect(200);

      expect(got.body.flagged).toBe(true);
      expect(got.body.flagLabels).toContain('HIGH_VELOCITY');
    } finally {
      await dataSource.getRepository(TransactionEntity).delete({ accountId });
    }
  });
});
