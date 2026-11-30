import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { User } from '../database/entities/user.entity';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;
  let userRepository: any;
  let jwtService: any;

  beforeEach(async () => {
    userRepository = {
      findOne: jest.fn(),
      create: jest.fn((dto: any) => dto),
      save: jest.fn((user: any) => Promise.resolve({ id: 'u1', ...user })),
    };

    jwtService = {
      sign: jest.fn(() => 'mock-jwt-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(User),
          useValue: userRepository,
        },
        {
          provide: JwtService,
          useValue: jwtService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should validate user with correct password and return access token on login', async () => {
    const rawPass = 'password123';
    const hashedPassword = await bcrypt.hash(rawPass, 10);
    const mockUser = {
      id: 'uuid-1',
      email: 'doctor@hospital.com',
      password: hashedPassword,
      name: 'Dr. John',
      role: 'STAFF',
    };

    userRepository.findOne.mockResolvedValue(mockUser);

    const result = await service.login({
      email: 'doctor@hospital.com',
      password: rawPass,
    });

    expect(result.accessToken).toBe('mock-jwt-token');
    expect(result.user.email).toBe('doctor@hospital.com');
  });

  it('should throw UnauthorizedException if password does not match', async () => {
    const hashedPassword = await bcrypt.hash('correctPassword', 10);
    userRepository.findOne.mockResolvedValue({
      id: 'uuid-1',
      email: 'doctor@hospital.com',
      password: hashedPassword,
    });

    await expect(
      service.login({
        email: 'doctor@hospital.com',
        password: 'wrongPassword',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
