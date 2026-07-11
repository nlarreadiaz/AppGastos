import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserRole } from '../../generated/prisma';
import { UserEntity } from '../users/domain/entities/user.entity';
import {
  USERS_REPOSITORY,
  type UsersRepository,
} from '../users/domain/repositories/users.repository';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import type { AuthResponse } from './types/auth-response.type';
import type { JwtPayload } from './types/jwt-payload.type';

@Injectable()
export class AuthService {
  private readonly passwordSaltRounds = 12;

  constructor(
    @Inject(USERS_REPOSITORY)
    private readonly usersRepository: UsersRepository,
    private readonly jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto): Promise<AuthResponse> {
    const email = this.normalizeEmail(registerDto.email);
    const existingUser = await this.usersRepository.findByEmail(email);

    if (existingUser !== null) {
      throw new ConflictException('A user with this email already exists');
    }

    const companyExists = await this.usersRepository.companyExists(
      registerDto.companyId,
    );

    if (!companyExists) {
      throw new NotFoundException('Company not found');
    }

    const passwordHash = await bcrypt.hash(
      registerDto.password,
      this.passwordSaltRounds,
    );
    const user = await this.usersRepository.create({
      companyId: registerDto.companyId,
      email,
      passwordHash,
      role: UserRole.EMPLOYEE,
    });

    return this.createAuthResponse(user);
  }

  async login(loginDto: LoginDto): Promise<AuthResponse> {
    const email = this.normalizeEmail(loginDto.email);
    const user = await this.usersRepository.findByEmail(email);

    if (user === null) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatches = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.createAuthResponse(user);
  }

  private async createAuthResponse(user: UserEntity): Promise<AuthResponse> {
    const payload: JwtPayload = {
      companyId: user.companyId,
      email: user.email,
      role: user.role,
      sub: user.id,
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      tokenType: 'Bearer',
      user: user.toAuthUser(),
    };
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
}
