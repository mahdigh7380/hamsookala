import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class RbacService {
  constructor(private readonly prisma: PrismaService) {}

  async listRoles() {
    return this.prisma.role.findMany({
      include: {
        rolePermissions: {
          include: { permission: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async listPermissions() {
    return this.prisma.permission.findMany({
      orderBy: [{ module: 'asc' }, { code: 'asc' }],
    });
  }

  async updateRolePermissions(roleId: string, permissionCodes: string[], actorId: string) {
    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!role) {
      throw new NotFoundException('نقش مورد نظر یافت نشد');
    }

    const perms = await this.prisma.permission.findMany({
      where: { code: { in: permissionCodes } },
    });

    await this.prisma.$transaction(async (tx: any) => {
      await tx.rolePermission.deleteMany({ where: { roleId } });
      if (perms.length > 0) {
        await tx.rolePermission.createMany({
          data: perms.map((p: { id: string }) => ({ roleId, permissionId: p.id })),
        });
      }
      await tx.auditLog.create({
        data: {
          actorId,
          action: 'RBAC_ROLE_PERMISSIONS_UPDATED',
          entityType: 'Role',
          entityId: roleId,
          afterData: { permissionCodes: perms.map((p: { code: string }) => p.code) },
        },
      });
    });

    return this.prisma.role.findUnique({
      where: { id: roleId },
      include: { rolePermissions: { include: { permission: true } } },
    });
  }
}
