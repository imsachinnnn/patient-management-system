import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import type { Bill } from './bill.entity';
import { PaymentStatus } from '../enums';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'bill_id', type: 'uuid' })
  billId: string;

  @Index({ unique: true })
  @Column({
    name: 'razorpay_order_id',
    type: 'varchar',
    length: 100,
    unique: true,
    nullable: true,
  })
  razorpayOrderId: string | null;

  @Column({
    name: 'razorpay_payment_id',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  razorpayPaymentId: string | null;

  @Column({
    name: 'razorpay_signature',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  razorpaySignature: string | null;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: {
      to: (value: number) => value,
      from: (value: string | number) => parseFloat(value as string),
    },
  })
  amount: number;

  @Column({ type: 'varchar', length: 10, default: 'INR' })
  currency: string;

  @Index()
  @Column({
    type: 'enum',
    enum: PaymentStatus,
    enumName: 'payment_status',
    default: PaymentStatus.CREATED,
  })
  status: PaymentStatus;

  @Column({
    name: 'payment_method',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  paymentMethod: string | null;

  @ManyToOne('Bill', (bill: Bill) => bill.payments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bill_id' })
  bill: Bill;

  @Index()
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
