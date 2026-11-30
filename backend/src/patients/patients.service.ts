import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Patient } from '../database/entities/patient.entity';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { QueryPatientsDto } from './dto/query-patients.dto';

@Injectable()
export class PatientsService {
  constructor(
    @InjectRepository(Patient)
    private readonly patientRepository: Repository<Patient>,
  ) {}

  private async assertEmailAvailable(email: string, excludeId?: string): Promise<string> {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await this.patientRepository.findOne({
      where: { email: normalizedEmail },
    });

    if (existing && existing.id !== excludeId) {
      throw new ConflictException(
        `A patient with email "${email}" already exists`,
      );
    }

    return normalizedEmail;
  }

  async findAll(query: QueryPatientsDto) {
    const { search, gender, page = 1, limit = 10 } = query;
    const qb = this.patientRepository.createQueryBuilder('patient');

    if (search && search.trim() !== '') {
      qb.andWhere('LOWER(patient.name) LIKE LOWER(:search)', {
        search: `%${search.trim()}%`,
      });
    }

    if (gender) {
      qb.andWhere('patient.gender = :gender', { gender });
    }

    qb.orderBy('patient.createdAt', 'DESC');
    qb.skip((page - 1) * limit);
    qb.take(limit);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async findOne(id: string) {
    const patient = await this.patientRepository.findOne({
      where: { id },
      relations: {
        bills: {
          payments: true,
        },
      },
      order: {
        bills: {
          createdAt: 'DESC',
        },
      },
    });

    if (!patient) {
      throw new NotFoundException(`Patient with ID "${id}" was not found`);
    }

    return patient;
  }

  async create(createPatientDto: CreatePatientDto) {
    const email = await this.assertEmailAvailable(createPatientDto.email);

    const patient = this.patientRepository.create({
      name: createPatientDto.name.trim(),
      age: createPatientDto.age,
      gender: createPatientDto.gender,
      phone: createPatientDto.phone.trim(),
      email,
      address: createPatientDto.address.trim(),
    });

    return this.patientRepository.save(patient);
  }

  async update(id: string, updatePatientDto: UpdatePatientDto) {
    const patient = await this.findOne(id);

    if (updatePatientDto.email) {
      patient.email = await this.assertEmailAvailable(updatePatientDto.email, id);
    }
    if (updatePatientDto.name !== undefined) {
      patient.name = updatePatientDto.name.trim();
    }
    if (updatePatientDto.age !== undefined) {
      patient.age = updatePatientDto.age;
    }
    if (updatePatientDto.gender !== undefined) {
      patient.gender = updatePatientDto.gender;
    }
    if (updatePatientDto.phone !== undefined) {
      patient.phone = updatePatientDto.phone.trim();
    }
    if (updatePatientDto.address !== undefined) {
      patient.address = updatePatientDto.address.trim();
    }

    return this.patientRepository.save(patient);
  }

  async remove(id: string) {
    const patient = await this.findOne(id);
    await this.patientRepository.remove(patient);
    return {
      message: 'Patient record and associated bills deleted successfully',
      id,
    };
  }
}
