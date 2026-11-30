import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Bill } from '../database/entities/bill.entity';
import { Patient } from '../database/entities/patient.entity';
import { CreateBillDto } from './dto/create-bill.dto';
import { UpdateBillDto } from './dto/update-bill.dto';
import { QueryBillsDto } from './dto/query-bills.dto';
import { BillStatus } from '../database/enums';

@Injectable()
export class BillingService implements OnModuleInit {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    @InjectRepository(Bill)
    private readonly billRepository: Repository<Bill>,
    @InjectRepository(Patient)
    private readonly patientRepository: Repository<Patient>,
    @Optional()
    private readonly dataSource?: DataSource,
  ) {}

  async onModuleInit() {
    if (!this.dataSource) return;
    try {
      await this.dataSource.query(
        'ALTER TABLE bills ADD COLUMN IF NOT EXISTS amount NUMERIC(12, 2);',
      );
      await this.dataSource.query(
        'ALTER TABLE bills ADD COLUMN IF NOT EXISTS tax NUMERIC(12, 2) NOT NULL DEFAULT 0;',
      );
      await this.dataSource.query(
        'UPDATE bills SET amount = total_amount WHERE amount IS NULL;',
      );
      await this.dataSource.query(
        'ALTER TABLE bills ALTER COLUMN amount SET DEFAULT 0;',
      );
      await this.dataSource.query(
        'ALTER TABLE bills ALTER COLUMN amount SET NOT NULL;',
      );
    } catch (error: any) {
      this.logger.warn(
        `Billing column sync skipped: ${error?.message || error}`,
      );
    }
  }

  private generateBillNumber(): string {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(1000 + Math.random() * 9000);
    return `BILL-${timestamp}-${random}`;
  }

  private roundCurrency(value: number): number {
    return Number(value.toFixed(2));
  }

  private resolveBillAmounts(input: {
    amount?: number;
    tax?: number;
    totalAmount?: number;
  }) {
    const tax = this.roundCurrency(input.tax ?? 0);
    if (isNaN(tax) || tax < 0) {
      throw new BadRequestException('Tax cannot be negative');
    }

    let amount: number;
    let totalAmount: number;

    if (input.amount !== undefined) {
      amount = this.roundCurrency(input.amount);
      if (isNaN(amount) || amount <= 0) {
        throw new BadRequestException('Amount must be greater than 0');
      }
      totalAmount = this.roundCurrency(amount + tax);
    } else if (input.totalAmount !== undefined) {
      totalAmount = this.roundCurrency(input.totalAmount);
      if (isNaN(totalAmount) || totalAmount <= 0) {
        throw new BadRequestException('Total amount must be greater than 0');
      }
      amount = this.roundCurrency(totalAmount - tax);
      if (amount <= 0) {
        throw new BadRequestException('Tax cannot exceed total amount');
      }
    } else {
      throw new BadRequestException('Amount is required');
    }

    return { amount, tax, totalAmount };
  }

  private async assertPatientExists(patientId: string): Promise<Patient> {
    const patient = await this.patientRepository.findOne({
      where: { id: patientId },
    });

    if (!patient) {
      throw new NotFoundException(
        `Patient with ID "${patientId}" does not exist`,
      );
    }

    return patient;
  }

  async findAll(query: QueryBillsDto) {
    const { patientId, status, search, page = 1, limit = 10 } = query;
    const qb = this.billRepository
      .createQueryBuilder('bill')
      .leftJoinAndSelect('bill.patient', 'patient')
      .leftJoinAndSelect('bill.payments', 'payments');

    if (patientId) {
      qb.andWhere('bill.patientId = :patientId', { patientId });
    }

    if (status) {
      qb.andWhere('bill.status = :status', { status });
    }

    if (search && search.trim() !== '') {
      qb.andWhere(
        '(LOWER(bill.billNumber) LIKE LOWER(:search) OR LOWER(bill.description) LIKE LOWER(:search) OR LOWER(patient.name) LIKE LOWER(:search))',
        { search: `%${search.trim()}%` },
      );
    }

    qb.orderBy('bill.createdAt', 'DESC');
    qb.skip((page - 1) * limit);
    qb.take(limit);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async findOne(id: string) {
    const bill = await this.billRepository.findOne({
      where: { id },
      relations: {
        patient: true,
        payments: true,
      },
      order: {
        payments: {
          createdAt: 'DESC',
        },
      },
    });

    if (!bill) {
      throw new NotFoundException(`Bill with ID "${id}" was not found`);
    }

    return bill;
  }

  async create(createBillDto: CreateBillDto) {
    const patient = await this.assertPatientExists(createBillDto.patientId);
    const { amount, tax, totalAmount } = this.resolveBillAmounts({
      amount: createBillDto.amount,
      tax: createBillDto.tax,
      totalAmount: createBillDto.totalAmount,
    });

    const billNumber = createBillDto.billNumber?.trim() || this.generateBillNumber();

    const bill = this.billRepository.create({
      patientId: createBillDto.patientId,
      billNumber,
      description: createBillDto.description?.trim() || 'Medical Consultation & Services',
      amount,
      tax,
      totalAmount,
      status: BillStatus.PENDING,
      dueDate: createBillDto.dueDate || null,
      patient,
    });

    return this.billRepository.save(bill);
  }

  async update(id: string, updateBillDto: UpdateBillDto) {
    const bill = await this.findOne(id);

    const hasAmountChange =
      updateBillDto.amount !== undefined ||
      updateBillDto.tax !== undefined ||
      updateBillDto.totalAmount !== undefined;

    if (hasAmountChange) {
      const nextAmounts = this.resolveBillAmounts({
        amount: updateBillDto.amount ?? (updateBillDto.totalAmount === undefined ? Number(bill.amount) : undefined),
        tax: updateBillDto.tax ?? Number(bill.tax ?? 0),
        totalAmount: updateBillDto.totalAmount,
      });

      if (bill.status === BillStatus.PAID && nextAmounts.totalAmount !== Number(bill.totalAmount)) {
        throw new BadRequestException('Cannot modify the amount of an already paid bill');
      }

      bill.amount = nextAmounts.amount;
      bill.tax = nextAmounts.tax;
      bill.totalAmount = nextAmounts.totalAmount;
    }

    if (updateBillDto.patientId && updateBillDto.patientId !== bill.patientId) {
      const patient = await this.assertPatientExists(updateBillDto.patientId);
      bill.patientId = updateBillDto.patientId;
      bill.patient = patient;
    }

    if (updateBillDto.description !== undefined) {
      bill.description = updateBillDto.description.trim();
    }
    if (updateBillDto.dueDate !== undefined) {
      bill.dueDate = updateBillDto.dueDate || null;
    }
    if (updateBillDto.status !== undefined) {
      bill.status = updateBillDto.status;
    }

    return this.billRepository.save(bill);
  }

  async remove(id: string) {
    const bill = await this.findOne(id);
    await this.billRepository.remove(bill);
    return {
      message: 'Bill deleted successfully',
      id,
    };
  }

  async getDashboardStats() {
    const raw = await this.billRepository
      .createQueryBuilder('bill')
      .select('COUNT(bill.id)', 'totalBills')
      .addSelect('COALESCE(SUM(bill.totalAmount), 0)', 'totalBilled')
      .addSelect(
        `COALESCE(SUM(CASE WHEN bill.status = :paid THEN bill.totalAmount ELSE 0 END), 0)`,
        'totalPaid',
      )
      .addSelect(
        `COALESCE(SUM(CASE WHEN bill.status = :pending THEN bill.totalAmount ELSE 0 END), 0)`,
        'totalPending',
      )
      .setParameters({
        paid: BillStatus.PAID,
        pending: BillStatus.PENDING,
      })
      .getRawOne();

    return {
      totalBills: parseInt(raw?.totalBills ?? '0', 10),
      totalBilled: Number(parseFloat(raw?.totalBilled ?? '0').toFixed(2)),
      totalPaid: Number(parseFloat(raw?.totalPaid ?? '0').toFixed(2)),
      totalPending: Number(parseFloat(raw?.totalPending ?? '0').toFixed(2)),
    };
  }
}
