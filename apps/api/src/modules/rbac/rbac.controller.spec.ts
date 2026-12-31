import { RoleCode } from '@hamsookala/shared';
import { PERMISSIONS_KEY, ROLES_KEY } from '../../common/decorators/auth.decorators';
import { RbacController } from './rbac.controller';

describe('RbacController authorization', () => {
  it('allows both administrator roles to read the dashboard role overview', () => {
    expect(Reflect.getMetadata(ROLES_KEY, RbacController)).toEqual([
      RoleCode.SUPER_ADMIN,
      RoleCode.ADMIN,
    ]);
    expect(Reflect.getMetadata(PERMISSIONS_KEY, RbacController)).toBeUndefined();
  });

  it('keeps permission updates restricted to SUPER_ADMIN with rbac.manage', () => {
    const update = RbacController.prototype.updateRolePermissions;
    expect(Reflect.getMetadata(ROLES_KEY, update)).toEqual([RoleCode.SUPER_ADMIN]);
    expect(Reflect.getMetadata(PERMISSIONS_KEY, update)).toEqual(['rbac.manage']);
  });
});
