import { IsNotEmpty, IsUUID } from 'class-validator';

export class CreateOrderDto {
  @IsUUID('4', { message: 'Bill ID must be a valid UUID' })
  @IsNotEmpty({ message: 'Bill ID is required' })
  billId: string;
}
