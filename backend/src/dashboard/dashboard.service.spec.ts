import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DashboardService } from './dashboard.service';
import { Patient } from '../database/entities/patient.entity';
import { Bill } from '../database/entities/bill.entity';
import { BillingService } from '../billing/billing.service';

describe('DashboardService', () => {
  let service: DashboardService;
  let patientRepository: any;
  let billRepository: any;
  let billingService: any;

  beforeEach(async () => {
    patientRepository = {
      count: jest.fn(async () => 4),
      find: jest.fn(async () => [{ id: 'p1', name: 'Alice' }]),
    };

    billRepository = {
      find: jest.fn(async () => [{ id: 'b1', billNumber: 'BILL-1001', totalAmount: 500 }]),
    };

    billingService = {
      getDashboardStats: jest.fn(async () => ({
        totalBills: 2,
        totalBilled: 1500,
        totalPaid: 1000,
        totalPending: 500,
      })),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        { provide: getRepositoryToken(Patient), useValue: patientRepository },
        { provide: getRepositoryToken(Bill), useValue: billRepository },
        { provide: BillingService, useValue: billingService },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
  });

  it('should aggregate stats and recent records in parallel', async () => {
    const summary = await service.getSummary();
    expect(summary.stats.totalPatients).toBe(4);
    expect(summary.stats.totalPaid).toBe(1000);
    expect(summary.recentPatients).toHaveLength(1);
    expect(summary.recentBills).toHaveLength(1);
  });
});
