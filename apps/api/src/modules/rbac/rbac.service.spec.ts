import { NotFoundException } from '@nestjs/common';
import { RbacService } from './rbac.service';
import { PrismaService } from '../../common/prisma/prisma.service';

describe('RbacService', () => {
  it('should throw NotFoundException when updating unknown role', async () => {
    const prisma: any = {
      role: { findUnique: jest.fn().mockResolvedValue(null) },
    };
    const service = new RbacService(prisma as PrismaService);
    await expect(
      service.updateRolePermissions('missing', ['users.read'], 'admin-1'),
    ).rejects.toThrow(NotFoundException);
  });

  it('should replace permissions and log audit event inside a transaction', async () => {
    const tx = {
      rolePermission: {
        deleteMany: jest.fn().mockResolvedValue({}),
        createMany: jest.fn().mockResolvedValue({}),
      },
      auditLog: {
        create: jest.fn().mockResolvedValue({}),
      },
    };
    const prisma: any = {
      role: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce({ id: 'r1', code: 'ADMIN' })
          .mockResolvedValueOnce({ id: 'r1', code: 'ADMIN', rolePermissions: [] }),
      },
      permission: {
        findMany: jest.fn().mockResolvedValue([{ id: 'p1', code: 'users.read' }]),
      },
      $transaction: jest.fn((cb: any) => cb(tx)),
    };

    const service = new RbacService(prisma as PrismaService);
    await service.updateRolePermissions('r1', ['users.read'], 'super-1');

    expect(tx.rolePermission.deleteMany).toHaveBeenCalledWith({ where: { roleId: 'r1' } });
    expect(tx.rolePermission.createMany).toHaveBeenCalledWith({
      data: [{ roleId: 'r1', permissionId: 'p1' }],
    });
    expect(tx.auditLog.create).toHaveBeenCalledTimes(1);
  });
});
