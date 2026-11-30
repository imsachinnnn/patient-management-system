import {
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsPositive,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Gender } from '../../database/enums';

export class CreatePatientDto {
  @IsString({ message: 'Patient name must be a string' })
  @IsNotEmpty({ message: 'Patient name is required' })
  @MaxLength(255)
  name: string;

  @Type(() => Number)
  @IsInt({ message: 'Age must be an integer' })
  @IsPositive({ message: 'Age must be greater than 0' })
  @Min(1, { message: 'Age must be at least 1' })
  age: number;

  @IsEnum(Gender, {
    message: 'Gender must be MALE, FEMALE, or OTHER',
  })
  @IsNotEmpty({ message: 'Gender is required' })
  gender: Gender;

  @IsString({ message: 'Phone number must be a string' })
  @IsNotEmpty({ message: 'Phone number is required' })
  @MaxLength(20)
  phone: string;

  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email address is required' })
  @MaxLength(255)
  email: string;

  @IsString({ message: 'Address must be a string' })
  @IsNotEmpty({ message: 'Address is required' })
  address: string;
}
