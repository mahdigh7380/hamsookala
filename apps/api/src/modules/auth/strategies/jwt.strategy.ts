import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { AuthenticatedUser } from '../../../common/decorators/auth.decorators';
import { usernameFor } from '@hamsookala/shared';

interface JwtPayload {
  sub: string;
  phone: string;
  role: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_ACCESS_SECRET', 'dev_access_secret_change_me'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    if (!user || user.status === 'BLOCKED') {
      throw new UnauthorizedException('حساب کاربری نامعتبر یا مسدود است');
    }

    return {
      id: user.id,
      phone: user.phone,
      username: usernameFor(user),
      fullName: user.fullName,
      shopName: user.shopName,
      role: user.role.code,
      status: user.status,
      priceLevel: user.priceLevel,
      permissions: user.role.rolePermissions.map((rp: { permission: { code: string } }) => rp.permission.code),
    };
  }
}
