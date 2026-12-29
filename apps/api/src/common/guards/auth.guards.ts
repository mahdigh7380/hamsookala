import { Injectable, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { isObservable, lastValueFrom } from 'rxjs';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY, ROLES_KEY, PERMISSIONS_KEY, AuthenticatedUser } from '../decorators/auth.decorators';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext): boolean | Promise<boolean> | import('rxjs').Observable<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!isPublic) return super.canActivate(context);

    // Public catalog endpoints still need an optional JWT so an approved
    // customer can receive prices. A missing/invalid token simply means guest;
    // it must never turn into a public price response.
    const request = context.switchToHttp().getRequest();
    if (!request.headers.authorization) return true;
    const asGuest = () => { request.user = undefined; return true; };
    try {
      const result = super.canActivate(context);
      if (isObservable(result)) {
        return lastValueFrom(result).then(() => true).catch(asGuest);
      }
      return Promise.resolve(result).then(() => true).catch(asGuest);
    } catch {
      return asGuest();
    }
  }
}

@Injectable()
export class RolesGuard {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user: AuthenticatedUser | undefined = request.user;
    if (!user || !requiredRoles.includes(user.role)) {
      throw new ForbiddenException('دسترسی لازم برای این عملیات را ندارید');
    }
    return true;
  }
}

@Injectable()
export class PermissionsGuard {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPerms = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredPerms || requiredPerms.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user: AuthenticatedUser | undefined = request.user;
    if (!user) throw new ForbiddenException('دسترسی غیرمجاز');

    if (user.role === 'SUPER_ADMIN') return true;

    const hasAll = requiredPerms.every((p) => user.permissions.includes(p));
    if (!hasAll) {
      throw new ForbiddenException('مجوز انجام این عملیات مالی یا مدیریتی را ندارید');
    }
    return true;
  }
}
