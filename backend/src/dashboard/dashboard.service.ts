import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Patient } from '../database/entities/patient.entity';
import { Bill } from '../database/entities/bill.entity';
import { BillingService } from '../billing/billing.service';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Patient)
    private readonly patientRepository: Repository<Patient>,
    @InjectRepository(Bill)
    private readonly billRepository: Repository<Bill>,
    private readonly billingService: BillingService,
  ) {}

  async getSummary() {
    const [totalPatients, billStats, recentPatients, recentBills] =
      await Promise.all([
        this.patientRepository.count(),
        this.billingService.getDashboardStats(),
        this.patientRepository.find({
          order: { createdAt: 'DESC' },
          take: 5,
        }),
        this.billRepository.find({
          relations: { patient: true },
          order: { createdAt: 'DESC' },
          take: 5,
        }),
      ]);

    return {
      stats: {
        totalPatients,
        ...billStats,
      },
      recentPatients,
      recentBills,
    };
  }
}
