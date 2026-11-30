import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import * as crypto from 'crypto';
import Razorpay from 'razorpay';
import { Payment } from '../database/entities/payment.entity';
import { Bill } from '../database/entities/bill.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { FailPaymentDto } from './dto/fail-payment.dto';
import { BillStatus, PaymentStatus } from '../database/enums';

const PLACEHOLDER_KEYS = new Set([
  '',
  'rzp_test_sample_key_id',
  'rzp_test_your_key_id',
  'sample_razorpay_secret_key',
  'your_razorpay_key_secret',
]);

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private razorpayClient: Razorpay | null = null;
  private readonly keyId: string;
  private readonly keySecret: string;
  private readonly nodeEnv: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly dataSource: DataSource,
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    @InjectRepository(Bill)
    private readonly billRepository: Repository<Bill>,
  ) {
    this.keyId = this.configService.get<string>('RAZORPAY_KEY_ID', '').replace(/^["']|["']$/g, '').trim();
    this.keySecret = this.configService.get<string>('RAZORPAY_KEY_SECRET', '').replace(/^["']|["']$/g, '').trim();
    this.nodeEnv = this.configService.get<string>('NODE_ENV', 'development');

    if (this.hasConfiguredCredentials()) {
      try {
        this.razorpayClient = new Razorpay({
          key_id: this.keyId,
          key_secret: this.keySecret,
        });
      } catch (err: any) {
        this.logger.warn(`Could not initialize Razorpay client: ${err?.message}`);
      }
    }
  }

  private hasConfiguredCredentials(): boolean {
    return (
      !PLACEHOLDER_KEYS.has(this.keyId.trim()) &&
      !PLACEHOLDER_KEYS.has(this.keySecret.trim())
    );
  }

  private verifyHmacSignature(
    orderId: string,
    paymentId: string,
    signature: string,
  ): boolean {
    const expected = crypto
      .createHmac('sha256', this.keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expected, 'utf8');
    const providedBuf = Buffer.from(signature, 'utf8');

    if (expectedBuf.length !== providedBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedBuf, providedBuf);
  }

  async createOrder(createOrderDto: CreateOrderDto) {
    const { billId } = createOrderDto;

    const bill = await this.billRepository.findOne({
      where: { id: billId },
      relations: { patient: true },
    });

    if (!bill) {
      throw new NotFoundException(`Bill with ID "${billId}" was not found`);
    }

    if (bill.status === BillStatus.PAID) {
      throw new BadRequestException('This bill has already been paid');
    }

    if (bill.status === BillStatus.CANCELLED) {
      throw new BadRequestException('Cannot pay a cancelled bill');
    }

    const totalAmount = Number(bill.totalAmount);
    if (isNaN(totalAmount) || totalAmount <= 0) {
      throw new BadRequestException('Bill amount must be greater than 0');
    }

    const amountInPaise = Math.round(totalAmount * 100);
    const receipt = `rcpt_${bill.billNumber.slice(0, 30)}`;

    let orderId: string;
    let mode: 'razorpay' | 'simulation' = 'razorpay';

    if (this.hasConfiguredCredentials() && this.razorpayClient) {
      try {
        const order = await this.razorpayClient.orders.create({
          amount: amountInPaise,
          currency: 'INR',
          receipt,
          notes: {
            billId: bill.id,
            billNumber: bill.billNumber,
            patientName: bill.patient?.name || 'Patient',
          },
        });
        orderId = order.id;
      } catch (err: any) {
        const rzpDesc =
          err?.error?.description ||
          err?.message ||
          'Unable to create Razorpay payment order.';
        this.logger.error(
          `Razorpay order creation failed (status=${err?.statusCode}): ${rzpDesc}`,
          err?.stack,
        );
        if (err?.statusCode === 400) {
          throw new BadRequestException(`Razorpay error: ${rzpDesc}`);
        }
        if (err?.statusCode === 401) {
          throw new InternalServerErrorException(
            'Razorpay authentication failed. Verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env and restart the backend.',
          );
        }
        throw new InternalServerErrorException(`Razorpay error: ${rzpDesc}`);
      }
    } else if (this.nodeEnv !== 'production') {
      mode = 'simulation';
      orderId = `order_sim_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    } else {
      throw new InternalServerErrorException(
        'Razorpay payment gateway is not configured on the server.',
      );
    }

    const payment = this.paymentRepository.create({
      billId: bill.id,
      razorpayOrderId: orderId,
      amount: totalAmount,
      currency: 'INR',
      status: PaymentStatus.CREATED,
    });

    await this.paymentRepository.save(payment);

    return {
      orderId,
      amount: amountInPaise,
      currency: 'INR',
      keyId: this.keyId,
      paymentId: payment.id,
      billNumber: bill.billNumber,
      patientName: bill.patient?.name,
      mode,
    };
  }

  async verifyPayment(verifyPaymentDto: VerifyPaymentDto) {
    const {
      billId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      paymentMethod,
    } = verifyPaymentDto;

    const isSimulationOrder =
      !this.hasConfiguredCredentials() &&
      this.nodeEnv !== 'production' &&
      razorpayOrderId.startsWith('order_sim_');

    const isSignatureValid = isSimulationOrder
      ? razorpaySignature === `sim_sig_${razorpayOrderId}`
      : this.verifyHmacSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);

    const txResult = await this.dataSource.transaction(async (manager) => {
      const bill = await manager.findOne(Bill, {
        where: { id: billId },
      });

      if (!bill) {
        throw new NotFoundException(`Bill with ID "${billId}" was not found`);
      }

      if (bill.status === BillStatus.PAID) {
        throw new BadRequestException('This bill has already been paid');
      }

      const payment = await manager.findOne(Payment, {
        where: { billId, razorpayOrderId },
      });

      if (!payment) {
        throw new NotFoundException(
          `Payment order "${razorpayOrderId}" for this bill was not found`,
        );
      }

      if (payment.status === PaymentStatus.PAID) {
        throw new BadRequestException('This payment order has already been processed');
      }

      if (!isSignatureValid) {
        payment.status = PaymentStatus.FAILED;
        payment.razorpayPaymentId = razorpayPaymentId;
        payment.razorpaySignature = razorpaySignature;
        await manager.save(payment);

        return {
          verified: false,
          billId: bill.id,
          billStatus: bill.status,
          paymentId: payment.id,
        };
      }

      payment.status = PaymentStatus.PAID;
      payment.razorpayPaymentId = razorpayPaymentId;
      payment.razorpaySignature = razorpaySignature;
      payment.paymentMethod =
        paymentMethod || (isSimulationOrder ? 'Test Simulation' : 'Razorpay');
      await manager.save(payment);

      bill.status = BillStatus.PAID;
      await manager.save(bill);

      return {
        verified: true,
        billId: bill.id,
        billStatus: bill.status,
        paymentId: payment.id,
      };
    });

    if (!txResult.verified) {
      throw new BadRequestException(
        'Payment verification failed: Invalid payment signature',
      );
    }

    return {
      success: true,
      message: 'Payment verified and bill marked as PAID',
      billId: txResult.billId,
      billStatus: txResult.billStatus,
      paymentId: txResult.paymentId,
      razorpayPaymentId,
    };
  }

  async recordFailure(failPaymentDto: FailPaymentDto) {
    const { billId, razorpayOrderId, razorpayPaymentId, reason } = failPaymentDto;

    const payment = await this.paymentRepository.findOne({
      where: { billId, razorpayOrderId },
    });

    if (!payment) {
      throw new NotFoundException(
        `Payment order "${razorpayOrderId}" for this bill was not found`,
      );
    }

    if (payment.status !== PaymentStatus.PAID) {
      payment.status = PaymentStatus.FAILED;
      if (razorpayPaymentId) {
        payment.razorpayPaymentId = razorpayPaymentId;
      }
      await this.paymentRepository.save(payment);
    }

    return {
      recorded: true,
      paymentId: payment.id,
      status: payment.status,
      reason: reason || 'Payment failed',
    };
  }

  async findAll(limit = 50) {
    return this.paymentRepository.find({
      relations: {
        bill: {
          patient: true,
        },
      },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async findByBill(billId: string) {
    return this.paymentRepository.find({
      where: { billId },
      relations: {
        bill: {
          patient: true,
        },
      },
      order: { createdAt: 'DESC' },
    });
  }
}
