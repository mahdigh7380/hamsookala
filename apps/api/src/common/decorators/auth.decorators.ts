import { SetMetadata, createParamDecorator, ExecutionContext } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

export const PERMISSIONS_KEY = 'permissions';
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export const ALLOW_MEMBERSHIP_STATUSES_KEY = 'allowMembershipStatuses';
export const AllowMembershipStatuses = (...statuses: string[]) =>
  SetMetadata(ALLOW_MEMBERSHIP_STATUSES_KEY, statuses);

export interface AuthenticatedUser {
  id: string;
  phone: string;
  username?: string;
  fullName?: string | null;
  shopName?: string | null;
  role: string;
  status: string;
  priceLevel: string;
  permissions: string[];
}

export const CurrentUser = createParamDecorator(
  (data: keyof AuthenticatedUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user: AuthenticatedUser | undefined = request.user;
    if (!user) return undefined;
    return data ? user[data] : user;
  },
);
