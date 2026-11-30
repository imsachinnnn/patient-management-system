import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PatientsService } from './patients.service';
import { Patient } from '../database/entities/patient.entity';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Gender } from '../database/enums';

describe('PatientsService', () => {
  let service: PatientsService;
  let patientRepository: any;

  beforeEach(async () => {
    patientRepository = {
      findOne: jest.fn(),
      create: jest.fn((dto: any) => dto),
      save: jest.fn((patient: any) => Promise.resolve({ id: 'p-uuid-1', ...patient })),
      remove: jest.fn(),
      createQueryBuilder: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PatientsService,
        {
          provide: getRepositoryToken(Patient),
          useValue: patientRepository,
        },
      ],
    }).compile();

    service = module.get<PatientsService>(PatientsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a new patient when email does not exist', async () => {
    patientRepository.findOne.mockResolvedValue(null);

    const dto = {
      name: 'Jane Doe',
      age: 28,
      gender: Gender.FEMALE,
      phone: '9876543210',
      email: 'jane@example.com',
      address: '123 Health Ave',
    };

    const result = await service.create(dto);
    expect(result.name).toBe('Jane Doe');
    expect(patientRepository.save).toHaveBeenCalled();
  });

  it('should throw ConflictException if patient email already exists', async () => {
    patientRepository.findOne.mockResolvedValue({ id: 'p1', email: 'jane@example.com' });

    const dto = {
      name: 'Jane Doe',
      age: 28,
      gender: Gender.FEMALE,
      phone: '9876543210',
      email: 'jane@example.com',
      address: '123 Health Ave',
    };

    await expect(service.create(dto)).rejects.toThrow(ConflictException);
  });

  it('should throw NotFoundException if patient does not exist on findOne', async () => {
    patientRepository.findOne.mockResolvedValue(null);
    await expect(service.findOne('invalid-id')).rejects.toThrow(NotFoundException);
  });
});
