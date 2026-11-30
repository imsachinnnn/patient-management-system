import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import type { Patient } from './patient.entity';
import type { Payment } from './payment.entity';
import { BillStatus } from '../enums';

const numericTransformer = {
  to: (value: number) => value,
  from: (value: string | number) => parseFloat((value ?? 0) as string),
};

@Entity('bills')
export class Bill {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'patient_id', type: 'uuid' })
  patientId: string;

  @Index({ unique: true })
  @Column({ name: 'bill_number', type: 'varchar', length: 50, unique: true })
  billNumber: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: numericTransformer,
  })
  amount: number;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: numericTransformer,
  })
  tax: number;

  @Column({
    name: 'total_amount',
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: numericTransformer,
  })
  totalAmount: number;

  @Index()
  @Column({
    type: 'enum',
    enum: BillStatus,
    enumName: 'bill_status',
    default: BillStatus.PENDING,
  })
  status: BillStatus;

  @Column({ name: 'due_date', type: 'date', nullable: true })
  dueDate: string | null;

  @ManyToOne('Patient', (patient: Patient) => patient.bills, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'patient_id' })
  patient: Patient;

  @OneToMany('Payment', (payment: Payment) => payment.bill, { cascade: true })
  payments: Payment[];

  @Index()
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
