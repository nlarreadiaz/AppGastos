import { AuthUser } from '../../users/domain/entities/user.entity';

export type AuthResponse = {
  accessToken: string;
  tokenType: 'Bearer';
  user: AuthUser;
};
