import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class VerifyPaymentDto {
  @IsUUID('4', { message: 'Bill ID must be a valid UUID' })
  @IsNotEmpty({ message: 'Bill ID is required' })
  billId: string;

  @IsString({ message: 'Razorpay Order ID is required' })
  @IsNotEmpty({ message: 'Razorpay Order ID cannot be empty' })
  razorpayOrderId: string;

  @IsString({ message: 'Razorpay Payment ID is required' })
  @IsNotEmpty({ message: 'Razorpay Payment ID cannot be empty' })
  razorpayPaymentId: string;

  @IsString({ message: 'Razorpay Signature is required' })
  @IsNotEmpty({ message: 'Razorpay Signature cannot be empty' })
  razorpaySignature: string;

  @IsOptional()
  @IsString()
  paymentMethod?: string;
}
