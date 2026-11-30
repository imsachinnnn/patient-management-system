import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BillingService } from './billing.service';
import { Bill } from '../database/entities/bill.entity';
import { Patient } from '../database/entities/patient.entity';
import { NotFoundException } from '@nestjs/common';
import { BillStatus } from '../database/enums';

describe('BillingService', () => {
  let service: BillingService;
  let billRepository: any;
  let patientRepository: any;

  beforeEach(async () => {
    billRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((dto: any) => dto),
      save: jest.fn((bill: any) => Promise.resolve({ id: 'bill-1', ...bill })),
      remove: jest.fn(),
      count: jest.fn(),
      createQueryBuilder: jest.fn(),
    };

    patientRepository = {
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingService,
        {
          provide: getRepositoryToken(Bill),
          useValue: billRepository,
        },
        {
          provide: getRepositoryToken(Patient),
          useValue: patientRepository,
        },
      ],
    }).compile();

    service = module.get<BillingService>(BillingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a bill with computed totalAmount (amount + tax) and PENDING status', async () => {
    patientRepository.findOne.mockResolvedValue({ id: 'p1', name: 'John Doe' });

    const result = await service.create({
      patientId: 'p1',
      description: 'Blood test and checkup',
      amount: 1000,
      tax: 180,
    });

    expect(result.status).toBe(BillStatus.PENDING);
    expect(result.amount).toBe(1000);
    expect(result.tax).toBe(180);
    expect(result.totalAmount).toBe(1180);
    expect(result.billNumber).toBeDefined();
  });

  it('should create a bill when only totalAmount is supplied', async () => {
    patientRepository.findOne.mockResolvedValue({ id: 'p1', name: 'John Doe' });

    const result = await service.create({
      patientId: 'p1',
      totalAmount: 1500,
    });

    expect(result.amount).toBe(1500);
    expect(result.tax).toBe(0);
    expect(result.totalAmount).toBe(1500);
  });

  it('should throw NotFoundException if patient does not exist when creating bill', async () => {
    patientRepository.findOne.mockResolvedValue(null);

    await expect(
      service.create({
        patientId: 'non-existing-patient',
        amount: 1000,
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
