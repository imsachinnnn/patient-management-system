import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../database/entities/user.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UserRole } from '../database/enums';

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

  async onModuleInit() {
    try {
      const adminEmail = 'admin@patientms.com';
      const existingAdmin = await this.userRepository.findOne({
        where: { email: adminEmail },
      });

      if (!existingAdmin) {
        const hashedPassword = await bcrypt.hash('Admin@123', 10);
        const adminUser = this.userRepository.create({
          email: adminEmail,
          password: hashedPassword,
          name: 'Administrator',
          role: UserRole.ADMIN,
        });
        await this.userRepository.save(adminUser);
        this.logger.log('Default admin user initialized (admin@patientms.com)');
      } else if (process.env.NODE_ENV !== 'production') {
        const isMatch = await bcrypt.compare('Admin@123', existingAdmin.password);
        if (!isMatch) {
          existingAdmin.password = await bcrypt.hash('Admin@123', 10);
          await this.userRepository.save(existingAdmin);
          this.logger.log('Default admin password synchronized');
        }
      }
    } catch (error: any) {
      this.logger.warn(
        `Database seed check skipped (Database may not be ready yet): ${error?.message || error}`,
      );
    }
  }

  private buildAuthResponse(user: User) {
    const payload = { sub: user.id, email: user.email, role: user.role };
    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  async validateUser(email: string, pass: string): Promise<User> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.userRepository.findOne({ where: { email: normalizedEmail } });
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(pass, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return user;
  }

  async login(loginDto: LoginDto) {
    const user = await this.validateUser(loginDto.email, loginDto.password);
    return this.buildAuthResponse(user);
  }

  async register(registerDto: RegisterDto) {
    const normalizedEmail = registerDto.email.trim().toLowerCase();
    const existing = await this.userRepository.findOne({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);
    const user = this.userRepository.create({
      email: normalizedEmail,
      password: hashedPassword,
      name: registerDto.name.trim(),
      role: UserRole.STAFF,
    });

    const saved = await this.userRepository.save(user);
    return this.buildAuthResponse(saved);
  }
}
