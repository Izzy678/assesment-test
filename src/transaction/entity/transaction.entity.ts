import {
    Column,
    CreateDateColumn,
    Entity,
    Index,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
  } from 'typeorm';
import { TransactionChannelEnum } from '../enum/transaction.enum';
  
  @Entity('transactions')
  @Index(['accountId', 'occurredAt'])
  export class TransactionEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;
  
    @Column()
    accountId: string;
  
    @Column({ type: 'bigint' })
    amountKobo: number;
  
    @Column({ length: 3 })
    currency: string;
  
    @Column({ type: 'simple-enum', enum: TransactionChannelEnum })
    channel: TransactionChannelEnum;
  
    @Column({ type: 'timestamptz' })
    occurredAt: Date;
  
    @Column({ default: false })
    flagged: boolean;
  
    @Column('simple-array', { default: '' })
    flagLabels: string[];
  
    @CreateDateColumn({ type: 'timestamptz' })
    createdAt: Date;
  
    @UpdateDateColumn({ type: 'timestamptz' })
    updatedAt: Date;
  }
  