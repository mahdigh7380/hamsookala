import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@hamsookala/shared';
import { AuthenticatedUser, CurrentUser, AllowMembershipStatuses, Public, RequirePermissions, Roles } from '../../common/decorators/auth.decorators';
import { CreateOrderIntakeDto } from './dto/order-intake.dto';
import { CheckoutDto, OrderRevisionDto, PaymentDto, RejectPaymentDto, ShipOrderDto } from './dto/checkout.dto';
import { OrderIntakeService } from './order-intake.service';
import { OrderWorkflowService } from './order-workflow.service';

const STAFF_ROLES = [
  RoleCode.SUPER_ADMIN,
  RoleCode.ADMIN,
  RoleCode.ACCOUNTANT,
  RoleCode.WAREHOUSE_OPERATOR,
  RoleCode.SALES_MANAGER,
];

@ApiTags('Orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly intake: OrderIntakeService,
    private readonly workflow: OrderWorkflowService,
  ) {}

  @Public()
  @Post('intake')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'ثبت درخواست سفارش مهمان / عمده گلس' })
  createIntake(@Body() dto: CreateOrderIntakeDto) {
    return this.intake.create(dto);
  }

  @Post()
  @ApiOperation({ summary: 'ثبت سفارش لوازم جانبی و صدور فاکتور برای حساب تاییدشده' })
  createOrder(@CurrentUser() user: AuthenticatedUser, @Body() dto: CheckoutDto) {
    return this.workflow.createOrder(user, dto);
  }

  @Get('me')
  @AllowMembershipStatuses('PENDING', 'APPROVED')
  @ApiOperation({ summary: 'سفارش‌های کاربر جاری' })
  myOrders(@CurrentUser() user: AuthenticatedUser) {
    return this.workflow.listForUser(user);
  }

  @Get('admin')
  @Roles(...STAFF_ROLES)
  @RequirePermissions('orders.manage')
  @ApiOperation({ summary: 'مدیریت سفارش‌ها، فاکتورها و پرداخت‌ها' })
  adminOrders() {
    return this.workflow.listAdmin();
  }

  @Post(':id/review')
  @Roles(...STAFF_ROLES)
  @RequirePermissions('orders.manage')
  review(@Param('id') id: string) {
    return this.workflow.reviewOrder(id);
  }

  @Post(':id/revise')
  @Roles(...STAFF_ROLES)
  @RequirePermissions('orders.manage')
  revise(@Param('id') id: string, @CurrentUser() admin: AuthenticatedUser, @Body() dto: OrderRevisionDto) {
    return this.workflow.reviseOrder(id, admin, dto);
  }

  @Post(':id/confirm')
  confirm(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.workflow.confirmOrder(id, user);
  }

  @Post(':id/payments')
  submitPayment(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser, @Body() dto: PaymentDto) {
    return this.workflow.submitPayment(id, user, dto);
  }

  @Post('payments/:paymentId/verify')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN, RoleCode.ACCOUNTANT)
  @RequirePermissions('payments.verify')
  verifyPayment(@Param('paymentId') paymentId: string, @CurrentUser() admin: AuthenticatedUser) {
    return this.workflow.verifyPayment(paymentId, admin);
  }

  @Post('payments/:paymentId/reject')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN, RoleCode.ACCOUNTANT)
  @RequirePermissions('payments.verify')
  rejectPayment(@Param('paymentId') paymentId: string, @CurrentUser() admin: AuthenticatedUser, @Body() dto: RejectPaymentDto) {
    return this.workflow.rejectPayment(paymentId, admin, dto);
  }

  @Post(':id/picking')
  @Roles(...STAFF_ROLES)
  @RequirePermissions('orders.manage')
  picking(@Param('id') id: string) {
    return this.workflow.startPicking(id);
  }

  @Post(':id/ship')
  @Roles(...STAFF_ROLES)
  @RequirePermissions('orders.manage')
  ship(@Param('id') id: string, @Body() dto: ShipOrderDto) {
    return this.workflow.shipOrder(id, dto);
  }

  @Post(':id/delivery-confirm')
  deliveryConfirm(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.workflow.confirmDelivery(id, user);
  }

  @Get(':id')
  @AllowMembershipStatuses('PENDING', 'APPROVED')
  detail(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.workflow.detail(id, user);
  }
}
