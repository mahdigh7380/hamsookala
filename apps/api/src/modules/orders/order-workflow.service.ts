import { randomBytes } from 'crypto';
import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import Decimal from 'decimal.js';
import { PriceLevel, RoleCode } from '@hamsookala/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuthenticatedUser } from '../../common/decorators/auth.decorators';
import { applyDiscountPercent, PricingEngineService } from '../pricing/pricing-engine.service';
import { ExchangeRateService } from '../exchange-rate/exchange-rate.service';
import { LedgerService } from '../ledger/ledger.service';
import { SettlementService } from '../payments/settlement.service';
import { RewardService } from '../rewards/reward.service';
import { CheckoutDto, ChequeInputDto, OrderRevisionDto, PaymentDto, RejectPaymentDto, ShipOrderDto } from './dto/checkout.dto';

interface PricedItem {
  productId: string;
  sku: string;
  name: string;
  variantId: string | null;
  variantLabel: string | null;
  quantity: number;
  unitPriceToman: string;
  lineTotalToman: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  status: string;
  revisionNumber: number;
  customerConfirmedRevision: number;
  items: any[];
  invoices: any[];
  [key: string]: any;
}

@Injectable()
export class OrderWorkflowService {
  private readonly logger = new Logger(OrderWorkflowService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly pricing: PricingEngineService,
    private readonly exchangeRate: ExchangeRateService,
    private readonly ledger: LedgerService,
    private readonly settlement: SettlementService,
    private readonly rewards: RewardService,
  ) {}

  private number(value: unknown): Decimal {
    try {
      return new Decimal(String(value ?? '').replace(/,/g, ''));
    } catch {
      throw new BadRequestException('مبلغ یا قیمت نامعتبر است');
    }
  }

  private async requireOrder(orderId: string, userId?: string): Promise<OrderRecord> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        invoices: { include: { payments: { include: { cheques: true } } } },
      },
    }) as OrderRecord | null;
    if (!order) throw new NotFoundException('سفارش یافت نشد');
    if (userId && order.userId !== userId) throw new ForbiddenException('این سفارش متعلق به شما نیست');
    return order;
  }

  private async priceItems(
    user: AuthenticatedUser,
    items: CheckoutDto['items'],
    rate: Decimal | null,
    pricingBasis: 'CASH' | 'CHEQUE',
  ): Promise<PricedItem[]> {
    const result: PricedItem[] = [];
    for (const item of items) {
      const product = await this.prisma.product.findFirst({
        where: {
          deletedAt: null,
          isActive: true,
          isAvailable: true,
          OR: [{ id: item.modelId }, { sku: item.modelId }, { slug: item.modelId }],
        },
        include: { category: true },
      });
      if (!product || product.category?.isActive === false) {
        throw new BadRequestException(`محصول ${item.modelId} در کاتالوگ فعال نیست`);
      }
      const variants = Array.isArray(product.variants) ? product.variants as any[] : [];
      let variant: any = null;
      if (variants.length) {
        if (!item.variantId) throw new BadRequestException(`برای ${product.name} لطفاً مدل یا تنوع را انتخاب کنید`);
        variant = variants.find((candidate, index) => String(candidate.id || candidate.label || candidate.name || `standard-${index}`) === item.variantId);
        if (!variant) throw new BadRequestException(`تنوع انتخاب‌شده برای ${product.name} معتبر نیست`);
        if (variant.stockQuantity === 0) throw new BadRequestException(`تنوع ${variant.label || variant.name || item.variantId} ناموجود است`);
      }

      let unitPrice: Decimal | null = null;
      const explicitVariantPrice = pricingBasis === 'CASH'
        ? variant?.cashPriceToman ?? variant?.priceToman
        : variant?.chequePriceToman ?? variant?.priceToman;
      if (explicitVariantPrice !== undefined && explicitVariantPrice !== null && explicitVariantPrice !== '') {
        unitPrice = this.number(explicitVariantPrice);
      } else if (rate && product.aedBasePrice) {
        const calculated = this.pricing.calculateForCustomer(
          product.aedBasePrice.toString(),
          rate,
          user.priceLevel as PriceLevel,
        );
        unitPrice = this.number(pricingBasis === 'CASH' ? calculated.cashPriceToman : calculated.chequePriceToman);
      } else {
        const explicitProductPrice = pricingBasis === 'CASH' ? product.cashPriceToman : product.chequePriceToman;
        if (explicitProductPrice !== null && explicitProductPrice !== undefined) unitPrice = this.number(explicitProductPrice);
      }
      const discountPercent = Number(product.amazingDiscountPercent || 0);
      if (unitPrice && discountPercent > 0) {
        unitPrice = applyDiscountPercent(unitPrice, discountPercent);
      }
      if (!unitPrice || unitPrice.lte(0)) throw new BadRequestException(`قیمت ${product.name} برای این روش پرداخت ثبت نشده است`);
      const lineTotal = unitPrice.mul(item.quantity);
      result.push({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        variantId: variant ? String(variant.id || item.variantId) : null,
        variantLabel: variant ? String(variant.label || variant.name || item.variantId) : null,
        quantity: item.quantity,
        unitPriceToman: unitPrice.toFixed(0),
        lineTotalToman: lineTotal.toFixed(0),
      });
    }
    return result;
  }

  private orderNumber(): string {
    return `HS-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString('hex').toUpperCase()}`;
  }

  async createOrder(user: AuthenticatedUser, dto: CheckoutDto) {
    if (user.status !== 'APPROVED') throw new ForbiddenException('حساب شما برای ثبت سفارش باید تایید شود');
    const fullName = dto.fullName?.trim();
    const address = dto.address?.trim();
    if (!fullName || !address) throw new BadRequestException('نام گیرنده و نشانی ارسال الزامی است');
    const rateInfo = await this.exchangeRate.getCurrentRate();
    const rate = rateInfo?.rate || null;
    const items = await this.priceItems(user, dto.items, rate, dto.pricingBasis);
    const subtotal = items.reduce((total, item) => total.plus(item.lineTotalToman), new Decimal(0));
    if (subtotal.lte(0)) throw new BadRequestException('مبلغ سفارش باید بزرگ‌تر از صفر باشد');
    const orderNumber = this.orderNumber();
    const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`;

    const created = await this.prisma.$transaction(async (tx: any) => {
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: user.id,
          status: 'PENDING_REVIEW',
          revisionNumber: 1,
          customerConfirmedRevision: 0,
          fullName,
          shopName: dto.shopName?.trim() || null,
          phone: dto.phone,
          province: dto.province?.trim() || null,
          city: dto.city?.trim() || null,
          address,
          postalCode: dto.postalCode?.trim() || null,
          notes: dto.notes?.trim() || null,
          items: { create: items },
        },
      });
      await tx.invoice.create({
        data: {
          invoiceNumber,
          orderId: order.id,
          userId: user.id,
          priceLevel: user.priceLevel as PriceLevel,
          exchangeRate: rate || 0,
          pricingBasis: dto.pricingBasis,
          subtotalToman: subtotal.toFixed(0),
          finalAmountToman: subtotal.toFixed(0),
          status: 'UNPAID',
        },
      });
      return order;
    });
    return this.requireOrder(created.id, user.id);
  }

  async listForUser(user: AuthenticatedUser) {
    return this.prisma.order.findMany({
      where: { userId: user.id },
      include: { items: true, invoices: { include: { payments: { include: { cheques: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async listAdmin() {
    return this.prisma.order.findMany({
      include: { items: true, invoices: { include: { payments: { include: { cheques: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async detail(orderId: string, user?: AuthenticatedUser) {
    const staffRoles = [
      RoleCode.SUPER_ADMIN,
      RoleCode.ADMIN,
      RoleCode.ACCOUNTANT,
      RoleCode.WAREHOUSE_OPERATOR,
      RoleCode.SALES_MANAGER,
    ];
    const isStaff = staffRoles.includes(user?.role as RoleCode);
    if (isStaff && user?.status !== 'APPROVED') {
      throw new ForbiddenException('دسترسی تیم مجاز فقط برای حساب تاییدشده فعال است');
    }
    return this.requireOrder(orderId, user && !isStaff ? user.id : undefined);
  }

  async reviewOrder(orderId: string) {
    const order = await this.requireOrder(orderId);
    if (order.status !== 'PENDING_REVIEW') throw new BadRequestException('این سفارش در مرحله بررسی نیست');
    if (!order.invoices.length) throw new BadRequestException('برای این سفارش فاکتور صادر نشده است');
    await this.prisma.order.update({ where: { id: orderId }, data: { status: 'PENDING_CUSTOMER_CONFIRM' } });
    return this.requireOrder(orderId);
  }

  async confirmOrder(orderId: string, user: AuthenticatedUser) {
    if (user.status !== 'APPROVED') throw new ForbiddenException('حساب شما برای تایید سفارش باید تایید عضویت شود');
    const order = await this.requireOrder(orderId, user.id);
    if (order.status !== 'PENDING_CUSTOMER_CONFIRM') throw new BadRequestException('سفارش در انتظار تایید مشتری نیست');
    if (order.customerConfirmedRevision > order.revisionNumber) throw new BadRequestException('نسخه فاکتور نامعتبر است');
    await this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'APPROVED_FOR_PAYMENT', customerConfirmedRevision: order.revisionNumber },
    });
    return this.requireOrder(orderId, user.id);
  }

  async reviseOrder(orderId: string, admin: AuthenticatedUser, dto: OrderRevisionDto) {
    const order = await this.requireOrder(orderId);
    if (['COMPLETED', 'CANCELLED', 'SHIPPED'].includes(order.status)) throw new BadRequestException('سفارش بسته یا ارسال‌شده قابل اصلاح نیست');
    const invoice = order.invoices[0];
    if (!invoice) throw new BadRequestException('فاکتور یافت نشد');
    if (invoice.payments.some((payment: any) => payment.status !== 'REJECTED')) throw new BadRequestException('پیش از اصلاح، پرداخت‌های ثبت‌شده را تعیین تکلیف کنید');
    const customer = await this.prisma.user.findUnique({ where: { id: order.userId } });
    if (!customer) throw new NotFoundException('مشتری سفارش یافت نشد');
    const rateInfo = await this.exchangeRate.getCurrentRate();
    const pricingBasis = invoice.pricingBasis === 'CHEQUE' ? 'CHEQUE' : 'CASH';
    let items: PricedItem[];
    if (dto.items) {
      items = await this.priceItems({
        id: customer.id,
        phone: customer.phone,
        role: customer.roleId,
        status: customer.status,
        priceLevel: customer.priceLevel,
        permissions: [],
      } as AuthenticatedUser, dto.items, rateInfo?.rate || null, pricingBasis);
    } else {
      items = order.items.map((item: any) => ({
        productId: item.productId,
        sku: item.sku,
        name: item.name,
        variantId: item.variantId,
        variantLabel: item.variantLabel,
        quantity: item.quantity,
        unitPriceToman: item.unitPriceToman.toString(),
        lineTotalToman: item.lineTotalToman.toString(),
      }));
    }
    const subtotal = items.reduce((total, item) => total.plus(item.lineTotalToman), new Decimal(0));
    const discount = dto.discountToman === undefined ? this.number(invoice.discountToman) : this.number(dto.discountToman);
    if (discount.lt(0) || discount.gt(subtotal)) throw new BadRequestException('تخفیف نامعتبر است');
    const finalAmount = subtotal.minus(discount);
    await this.prisma.$transaction(async (tx: any) => {
      if (dto.items) {
        await tx.orderItem.deleteMany({ where: { orderId } });
        await tx.orderItem.createMany({ data: items.map((item) => ({ ...item, orderId })) });
      }
      await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          subtotalToman: subtotal.toFixed(0),
          discountToman: discount.toFixed(0),
          finalAmountToman: finalAmount.toFixed(0),
          paidAmountToman: 0,
          exchangeRate: rateInfo?.rate || invoice.exchangeRate,
          status: 'UNPAID',
        },
      });
      await tx.order.update({
        where: { id: orderId },
        data: { status: 'PENDING_CUSTOMER_CONFIRM', revisionNumber: order.revisionNumber + 1 },
      });
      await tx.auditLog.create({
        data: { actorId: admin.id, action: 'ORDER_REVISED', entityType: 'Order', entityId: orderId, afterData: { revisionNumber: order.revisionNumber + 1 } },
      });
    });
    return this.requireOrder(orderId);
  }

  private validateCheques(cheques: ChequeInputDto[] | undefined, invoice: any, method: PaymentDto['method'], amount: Decimal, cashAmount: Decimal) {
    if (!['CHEQUE_PAPER', 'CHEQUE_DIGITAL', 'COMBINED'].includes(method)) {
      if (cheques?.length) throw new BadRequestException('این روش پرداخت نیاز به اطلاعات چک ندارد');
      return;
    }
    if (!cheques?.length) throw new BadRequestException('برای پرداخت چکی، اطلاعات حداقل یک چک لازم است');
    const chequeTotal = cheques.reduce((total, cheque) => total.plus(this.number(cheque.amountToman)), new Decimal(0));
    const expected = method === 'COMBINED' ? cashAmount.plus(chequeTotal) : chequeTotal;
    if (!expected.eq(amount)) throw new BadRequestException('مبلغ پرداخت با جمع چک‌ها و بخش نقدی مطابقت ندارد');
    for (const cheque of cheques) {
      if (this.number(cheque.amountToman).lte(0)) throw new BadRequestException('مبلغ چک باید بزرگ‌تر از صفر باشد');
      const dueDate = new Date(cheque.dueDate);
      if (Number.isNaN(dueDate.getTime())) throw new BadRequestException('تاریخ سررسید چک نامعتبر است');
      this.settlement.assertValidChequeDueDate(new Date(invoice.issuedAt), dueDate);
    }
  }

  async submitPayment(orderId: string, user: AuthenticatedUser, dto: PaymentDto) {
    if (user.status !== 'APPROVED') throw new ForbiddenException('حساب شما برای ثبت پرداخت باید تایید عضویت شود');
    const order = await this.requireOrder(orderId, user.id);
    if (order.status !== 'APPROVED_FOR_PAYMENT') throw new BadRequestException('سفارش باید توسط مشتری تایید و آماده پرداخت شود');
    if (order.customerConfirmedRevision < order.revisionNumber) throw new BadRequestException('نسخه جدید فاکتور هنوز تایید نشده است');
    const invoice = order.invoices[0];
    if (!invoice) throw new BadRequestException('فاکتور یافت نشد');
    if (invoice.payments.some((payment: any) => payment.status === 'PENDING')) throw new BadRequestException('پرداخت قبلی هنوز در انتظار تایید است');
    const amount = this.number(dto.amountToman);
    const remaining = this.number(invoice.finalAmountToman).minus(invoice.paidAmountToman);
    if (amount.lte(0) || amount.gt(remaining)) throw new BadRequestException(`مبلغ پرداخت باید بین ۱ تا ${remaining.toFixed(0)} تومان باشد`);
    const cashAmount = dto.cashAmountToman === undefined ? new Decimal(0) : this.number(dto.cashAmountToman);
    if (dto.method === 'COMBINED' && cashAmount.lte(0)) throw new BadRequestException('در پرداخت ترکیبی بخش نقدی/کیف پول باید بزرگ‌تر از صفر باشد');
    if (dto.method !== 'COMBINED' && cashAmount.gt(0)) throw new BadRequestException('بخش نقدی فقط برای پرداخت ترکیبی مجاز است');
    this.validateCheques(dto.cheques, invoice, dto.method, amount, cashAmount);

    const payment = await this.prisma.$transaction(async (tx: any) => {
      const created = await tx.payment.create({
        data: {
          invoiceId: invoice.id,
          method: dto.method,
          amountToman: amount.toFixed(0),
          cashAmountToman: dto.method === 'COMBINED' ? cashAmount.toFixed(0) : null,
          receiptUrl: dto.receiptUrl?.trim() || null,
          notes: dto.notes?.trim() || null,
          cheques: dto.cheques?.length ? { create: dto.cheques.map((cheque) => ({
            type: dto.method === 'CHEQUE_PAPER' ? 'PAPER' : 'DIGITAL',
            amountToman: this.number(cheque.amountToman).toFixed(0),
            dueDate: new Date(cheque.dueDate),
            imageUrl: cheque.imageUrl || null,
          })) } : undefined,
        },
        include: { cheques: true },
      });
      await tx.order.update({ where: { id: orderId }, data: { status: 'PAYMENT_SUBMITTED' } });
      return created;
    });
    return this.requireOrder(orderId, user.id);
  }

  async verifyPayment(paymentId: string, admin: AuthenticatedUser) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { invoice: { include: { order: true } }, cheques: true },
    });
    if (!payment) throw new NotFoundException('پرداخت یافت نشد');
    if (payment.status !== 'PENDING') throw new BadRequestException('این پرداخت قبلاً تعیین تکلیف شده است');
    const walletAmount = payment.method === 'WALLET'
      ? this.number(payment.amountToman)
      : payment.method === 'COMBINED' ? this.number(payment.cashAmountToman || 0) : new Decimal(0);

    await this.prisma.$transaction(async (tx: any) => {
      if (walletAmount.gt(0)) {
        let wallet = await tx.wallet.findUnique({ where: { userId: payment.invoice.userId } });
        if (!wallet) wallet = await tx.wallet.create({ data: { userId: payment.invoice.userId, cachedBalance: 0, creditLimit: 0 } });
        const newBalance = this.number(wallet.cachedBalance).minus(walletAmount);
        if (newBalance.lt(this.number(wallet.creditLimit).neg())) throw new BadRequestException('موجودی و سقف اعتبار کیف پول برای این پرداخت کافی نیست');
        await this.ledger.postTransaction(tx, {
          idempotencyKey: `invoice-payment:${payment.id}`,
          type: 'INVOICE_PAYMENT',
          description: `پرداخت فاکتور ${payment.invoice.invoiceNumber} از کیف پول`,
          referenceType: 'INVOICE',
          referenceId: payment.invoice.id,
          createdById: admin.id,
          entries: [
            { walletId: wallet.id, accountCode: 'CUSTOMER_WALLET', direction: 'DEBIT', amount: walletAmount },
            { accountCode: 'SALES_REVENUE', direction: 'CREDIT', amount: walletAmount },
          ],
        });
        await tx.wallet.update({ where: { id: wallet.id }, data: { cachedBalance: newBalance.toFixed(0) } });
      }
      if (payment.cheques.length) await tx.cheque.updateMany({ where: { paymentId: payment.id }, data: { status: 'VERIFIED' } });
      await tx.payment.update({ where: { id: payment.id }, data: { status: 'VERIFIED', verifiedById: admin.id } });
      const paidAmount = this.number(payment.invoice.paidAmountToman).plus(payment.amountToman);
      const isPaid = paidAmount.gte(payment.invoice.finalAmountToman);
      await tx.invoice.update({
        where: { id: payment.invoice.id },
        data: { paidAmountToman: paidAmount.toFixed(0), status: isPaid ? 'PAID' : 'PARTIAL' },
      });
      await tx.order.update({
        where: { id: payment.invoice.orderId },
        data: { status: isPaid ? 'PAYMENT_VERIFIED' : 'APPROVED_FOR_PAYMENT' },
      });
      await tx.auditLog.create({
        data: { actorId: admin.id, action: 'PAYMENT_VERIFIED', entityType: 'Payment', entityId: payment.id, afterData: { amountToman: payment.amountToman.toString(), method: payment.method } },
      });
    });
    return this.prisma.payment.findUnique({ where: { id: paymentId }, include: { cheques: true } });
  }

  async rejectPayment(paymentId: string, admin: AuthenticatedUser, dto: RejectPaymentDto) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { invoice: { include: { order: true } }, cheques: true },
    });
    if (!payment) throw new NotFoundException('پرداخت یافت نشد');
    if (payment.status !== 'PENDING') throw new BadRequestException('این پرداخت قبلاً تعیین تکلیف شده است');

    await this.prisma.$transaction(async (tx: any) => {
      await tx.cheque.updateMany({ where: { paymentId: payment.id }, data: { status: 'REJECTED' } });
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'REJECTED', notes: dto.notes?.trim() || payment.notes || null, verifiedById: admin.id },
      });
      const paidAmount = this.number(payment.invoice.paidAmountToman);
      const isPaid = paidAmount.gte(payment.invoice.finalAmountToman);
      const orderStatus = isPaid
        ? 'PAYMENT_VERIFIED'
        : payment.invoice.order.customerConfirmedRevision >= payment.invoice.order.revisionNumber
          ? 'APPROVED_FOR_PAYMENT'
          : 'PENDING_CUSTOMER_CONFIRM';
      await tx.invoice.update({
        where: { id: payment.invoice.id },
        data: { status: isPaid ? 'PAID' : paidAmount.gt(0) ? 'PARTIAL' : 'UNPAID' },
      });
      await tx.order.update({ where: { id: payment.invoice.orderId }, data: { status: orderStatus } });
      await tx.auditLog.create({
        data: { actorId: admin.id, action: 'PAYMENT_REJECTED', entityType: 'Payment', entityId: payment.id, afterData: { amountToman: payment.amountToman.toString(), method: payment.method } },
      });
    });
    return this.prisma.payment.findUnique({ where: { id: paymentId }, include: { cheques: true } });
  }

  async startPicking(orderId: string) {
    const order = await this.requireOrder(orderId);
    const invoice = order.invoices[0];
    if (!invoice || this.number(invoice.paidAmountToman).lt(invoice.finalAmountToman)) throw new BadRequestException('پیش از جمع‌آوری، فاکتور باید کامل پرداخت شود');
    if (order.status !== 'PAYMENT_VERIFIED') throw new BadRequestException('سفارش در مرحله آماده پرداخت است');
    await this.prisma.order.update({ where: { id: orderId }, data: { status: 'PICKING' } });
    return this.requireOrder(orderId);
  }

  async shipOrder(orderId: string, dto: ShipOrderDto) {
    const order = await this.requireOrder(orderId);
    if (order.status !== 'PICKING') throw new BadRequestException('ابتدا باید جمع‌آوری کالا انجام شود');
    if (!dto.trackingCode.trim()) throw new BadRequestException('کد رهگیری ارسال الزامی است');
    await this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'SHIPPED', trackingCode: dto.trackingCode.trim(), shippingMethod: dto.shippingMethod || order.shippingMethod || 'POST', shippedAt: new Date() },
    });
    return this.requireOrder(orderId);
  }

  async confirmDelivery(orderId: string, user: AuthenticatedUser) {
    if (user.status !== 'APPROVED') throw new ForbiddenException('حساب شما برای تایید دریافت کالا باید تایید عضویت شود');
    const order = await this.requireOrder(orderId, user.id);
    if (order.status !== 'SHIPPED') throw new BadRequestException('سفارش هنوز ارسال نشده است');
    await this.prisma.order.update({ where: { id: orderId }, data: { status: 'COMPLETED', deliveryConfirmedAt: new Date() } });
    try {
      await this.rewards.evaluateAndCredit(order.userId);
    } catch (error) {
      // A reward must never prevent the customer from confirming delivery.
      this.logger.error(`30-day reward evaluation failed for user ${order.userId}`, error instanceof Error ? error.stack : String(error));
    }
    return this.requireOrder(orderId, user.id);
  }
}
