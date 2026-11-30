import {
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Gender } from '../../database/enums';

export class UpdatePatientDto {
  @IsOptional()
  @IsString({ message: 'Patient name must be a string' })
  @MaxLength(255)
  name?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Age must be an integer' })
  @IsPositive({ message: 'Age must be greater than 0' })
  @Min(1, { message: 'Age must be at least 1' })
  age?: number;

  @IsOptional()
  @IsEnum(Gender, {
    message: 'Gender must be MALE, FEMALE, or OTHER',
  })
  gender?: Gender;

  @IsOptional()
  @IsString({ message: 'Phone number must be a string' })
  @MaxLength(20)
  phone?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @MaxLength(255)
  email?: string;

  @IsOptional()
  @IsString({ message: 'Address must be a string' })
  address?: string;
}
