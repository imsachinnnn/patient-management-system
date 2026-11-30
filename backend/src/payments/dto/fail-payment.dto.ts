import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class FailPaymentDto {
  @IsUUID('4', { message: 'Bill ID must be a valid UUID' })
  @IsNotEmpty({ message: 'Bill ID is required' })
  billId: string;

  @IsString({ message: 'Razorpay Order ID is required' })
  @IsNotEmpty({ message: 'Razorpay Order ID cannot be empty' })
  razorpayOrderId: string;

  @IsOptional()
  @IsString()
  razorpayPaymentId?: string;

  @IsOptional()
  @IsString()
  reason?: string;
}
