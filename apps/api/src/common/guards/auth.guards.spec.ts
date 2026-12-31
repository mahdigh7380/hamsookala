import { ForbiddenException } from '@nestjs/common';
import {
  ALLOW_MEMBERSHIP_STATUSES_KEY,
  IS_PUBLIC_KEY,
} from '../decorators/auth.decorators';
import { MembershipStatusGuard } from './auth.guards';

describe('MembershipStatusGuard', () => {
  function contextFor(method: string, user: any) {
    const request = { method, user, headers: {} };
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({ getRequest: () => request }),
    } as any;
  }

  function guardWith(metadata: Record<string, any>) {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) => metadata[key]),
    } as any;
    return new MembershipStatusGuard(reflector);
  }

  it('allows a pending customer to read their own panel data', () => {
    const guard = guardWith({ [ALLOW_MEMBERSHIP_STATUSES_KEY]: ['PENDING', 'APPROVED'] });
    expect(guard.canActivate(contextFor('GET', { status: 'PENDING', role: 'CUSTOMER' }))).toBe(true);
  });

  it('blocks a pending customer from non-GET customer operations', () => {
    const guard = guardWith({});
    expect(() => guard.canActivate(contextFor('POST', { status: 'PENDING', role: 'CUSTOMER' })))
      .toThrow(ForbiddenException);
  });

  it('allows a rejected applicant to edit the profile but not read orders', () => {
    const profileGuard = guardWith({ [ALLOW_MEMBERSHIP_STATUSES_KEY]: ['PENDING', 'APPROVED', 'REJECTED'] });
    expect(profileGuard.canActivate(contextFor('PATCH', { status: 'REJECTED', role: 'CUSTOMER' }))).toBe(true);

    const ordersGuard = guardWith({ [ALLOW_MEMBERSHIP_STATUSES_KEY]: ['PENDING', 'APPROVED'] });
    expect(() => ordersGuard.canActivate(contextFor('GET', { status: 'REJECTED', role: 'CUSTOMER' })))
      .toThrow(ForbiddenException);
  });

  it('does not restrict public catalog routes', () => {
    const guard = guardWith({ [IS_PUBLIC_KEY]: true });
    expect(guard.canActivate(contextFor('POST', { status: 'REJECTED', role: 'CUSTOMER' }))).toBe(true);
  });
});
