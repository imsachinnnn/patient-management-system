import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BillStatus } from '../../database/enums';

export class UpdateBillDto {
  @IsOptional()
  @IsUUID('4', { message: 'Patient ID must be a valid UUID' })
  patientId?: string;

  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Amount must be a number with at most 2 decimal places' },
  )
  @IsPositive({ message: 'Amount must be greater than 0' })
  amount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Tax must be a number with at most 2 decimal places' },
  )
  @Min(0, { message: 'Tax cannot be negative' })
  tax?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Total amount must be a number with at most 2 decimal places' },
  )
  @IsPositive({ message: 'Total amount must be greater than 0' })
  totalAmount?: number;

  @IsOptional()
  @IsEnum(BillStatus, {
    message: 'Status must be PENDING, PAID, FAILED, or CANCELLED',
  })
  status?: BillStatus;

  @IsOptional()
  @IsString({ message: 'Due date must be a valid date string (YYYY-MM-DD)' })
  dueDate?: string;
}
