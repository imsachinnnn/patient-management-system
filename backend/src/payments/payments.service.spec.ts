import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import * as crypto from 'crypto';
import { PaymentsService } from './payments.service';
import { Payment } from '../database/entities/payment.entity';
import { Bill } from '../database/entities/bill.entity';
import { BadRequestException } from '@nestjs/common';
import { BillStatus, PaymentStatus } from '../database/enums';

describe('PaymentsService', () => {
  let service: PaymentsService;
  let paymentRepository: any;
  let billRepository: any;
  let configService: any;
  let dataSource: any;
  let savedItems: any[];

  const createServiceWithConfig = async (overrides: Record<string, string> = {}) => {
    savedItems = [];
    paymentRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((dto: any) => dto),
      save: jest.fn((payment: any) => Promise.resolve({ id: 'pmt-1', ...payment })),
    };

    billRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
    };

    configService = {
      get: jest.fn((key: string, defaultVal: string) =>
        overrides[key] !== undefined ? overrides[key] : defaultVal,
      ),
    };

    dataSource = {
      transaction: jest.fn(async (cb: any) => {
        const mockManager = {
          findOne: jest.fn((entity: any) => {
            if (entity === Bill) {
              return Promise.resolve({
                id: 'b1',
                totalAmount: 1000,
                status: BillStatus.PENDING,
              });
            }
            return Promise.resolve({
              id: 'pmt-1',
              billId: 'b1',
              status: PaymentStatus.CREATED,
            });
          }),
          save: jest.fn((item: any) => {
            savedItems.push({ ...item });
            return Promise.resolve(item);
          }),
          create: jest.fn((_entity: any, dto: any) => dto),
        };
        return cb(mockManager);
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        { provide: ConfigService, useValue: configService },
        { provide: DataSource, useValue: dataSource },
        { provide: getRepositoryToken(Payment), useValue: paymentRepository },
        { provide: getRepositoryToken(Bill), useValue: billRepository },
      ],
    }).compile();

    return module.get<PaymentsService>(PaymentsService);
  };

  beforeEach(async () => {
    service = await createServiceWithConfig();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create simulation order when Razorpay keys are not configured and never return secret', async () => {
    billRepository.findOne.mockResolvedValue({
      id: 'b1',
      billNumber: 'BILL-1001',
      totalAmount: 500,
      status: BillStatus.PENDING,
      patient: { name: 'Alice' },
    });

    const result = await service.createOrder({ billId: 'b1' });

    expect(result.amount).toBe(50000);
    expect(result.mode).toBe('simulation');
    expect(result.orderId).toMatch(/^order_sim_/);
    expect((result as any).keySecret).toBeUndefined();
  });

  it('should throw BadRequestException if bill is already PAID when creating order', async () => {
    billRepository.findOne.mockResolvedValue({
      id: 'b1',
      totalAmount: 500,
      status: BillStatus.PAID,
    });

    await expect(service.createOrder({ billId: 'b1' })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('should verify simulation payment and mark bill and payment as PAID', async () => {
    const result = await service.verifyPayment({
      billId: 'b1',
      razorpayOrderId: 'order_sim_123',
      razorpayPaymentId: 'pay_sim_456',
      razorpaySignature: 'sim_sig_order_sim_123',
    });

    expect(result.success).toBe(true);
    expect(result.billStatus).toBe(BillStatus.PAID);
  });

  it('should verify genuine HMAC-SHA256 signature when configured with real secret', async () => {
    const liveService = await createServiceWithConfig({
      RAZORPAY_KEY_ID: 'rzp_test_realkey123',
      RAZORPAY_KEY_SECRET: 'real_secret_key_xyz',
      NODE_ENV: 'production',
    });

    const orderId = 'order_live_999';
    const paymentId = 'pay_live_888';
    const validSig = crypto
      .createHmac('sha256', 'real_secret_key_xyz')
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const result = await liveService.verifyPayment({
      billId: 'b1',
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: validSig,
    });

    expect(result.success).toBe(true);
    expect(result.billStatus).toBe(BillStatus.PAID);
  });

  it('should persist FAILED payment status and throw BadRequestException on invalid signature', async () => {
    const liveService = await createServiceWithConfig({
      RAZORPAY_KEY_ID: 'rzp_test_realkey123',
      RAZORPAY_KEY_SECRET: 'real_secret_key_xyz',
    });

    await expect(
      liveService.verifyPayment({
        billId: 'b1',
        razorpayOrderId: 'order_live_999',
        razorpayPaymentId: 'pay_live_888',
        razorpaySignature: 'tampered_signature',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(savedItems.some((item) => item.status === PaymentStatus.FAILED)).toBe(true);
  });

  it('should record payment failure status when Razorpay checkout reports payment.failed', async () => {
    paymentRepository.findOne.mockResolvedValue({
      id: 'pmt-1',
      billId: 'b1',
      razorpayOrderId: 'order_live_999',
      status: PaymentStatus.CREATED,
    });

    const result = await service.recordFailure({
      billId: 'b1',
      razorpayOrderId: 'order_live_999',
      razorpayPaymentId: 'pay_failed_1',
      reason: 'Insufficient funds',
    });

    expect(result.recorded).toBe(true);
    expect(result.status).toBe(PaymentStatus.FAILED);
    expect(paymentRepository.save).toHaveBeenCalled();
  });
});
