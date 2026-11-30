import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { FailPaymentDto } from './dto/fail-payment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('create-order')
  @HttpCode(HttpStatus.CREATED)
  async createOrder(@Body() createOrderDto: CreateOrderDto) {
    return this.paymentsService.createOrder(createOrderDto);
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verifyPayment(@Body() verifyPaymentDto: VerifyPaymentDto) {
    return this.paymentsService.verifyPayment(verifyPaymentDto);
  }

  @Post('fail')
  @HttpCode(HttpStatus.OK)
  async recordFailure(@Body() failPaymentDto: FailPaymentDto) {
    return this.paymentsService.recordFailure(failPaymentDto);
  }

  @Get()
  async findAll(@Query('limit') limit?: number) {
    return this.paymentsService.findAll(limit ? Number(limit) : 50);
  }

  @Get('bill/:billId')
  async findByBill(
    @Param('billId', new ParseUUIDPipe({ version: '4' })) billId: string,
  ) {
    return this.paymentsService.findByBill(billId);
  }
}
