import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { BillStatus } from '../../database/enums';

export class QueryBillsDto {
  @IsOptional()
  @IsUUID('4')
  patientId?: string;

  @IsOptional()
  @IsEnum(BillStatus, {
    message: 'Status must be PENDING, PAID, FAILED, or CANCELLED',
  })
  status?: BillStatus;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;
}
