import { Injectable, BadRequestException } from '@nestjs/common';
import Decimal from 'decimal.js';
import { PrismaService } from '../../common/prisma/prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { PricingEngineService } from '../pricing/pricing-engine.service';

@Injectable()
export class WalletService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly pricing: PricingEngineService,
  ) {}

  async getOrCreateWallet(txClient: any, userId: string) {
    let wallet = await txClient.wallet.findUnique({ where: { userId } });
    if (!wallet) {
      wallet = await txClient.wallet.create({
        data: { userId, cachedBalance: '0', creditLimit: '0' },
      });
    }
    return wallet;
  }

  /**
   * Cash charge: 1x received amount. Not eligible for referral commission.
   */
  async chargeCash(
    userId: string,
    cashAmountToman: Decimal.Value,
    idempotencyKey: string,
    actorId: string,
  ) {
    const amount = new Decimal(cashAmountToman);
    if (amount.lte(0)) throw new BadRequestException('مبلغ شارژ باید بزرگ‌تر از صفر باشد');

    return this.prisma.$transaction(async (tx: any) => {
      const wallet = await this.getOrCreateWallet(tx, userId);
      const { transaction, deduplicated } = await this.ledger.postTransaction(tx, {
        idempotencyKey,
        type: 'WALLET_CHARGE_CASH',
        description: 'شارژ نقدی کیف پول (بدون پورسانت)',
        referenceType: 'WALLET',
        referenceId: wallet.id,
        createdById: actorId,
        entries: [
          { accountCode: 'CASH_CLEARING', direction: 'DEBIT', amount: amount.toFixed(0) },
          {
            walletId: wallet.id,
            accountCode: 'CUSTOMER_WALLET',
            direction: 'CREDIT',
            amount: amount.toFixed(0),
          },
        ],
      });

      if (deduplicated) return { wallet, transaction, deduplicated: true };

      const newBalance = new Decimal(wallet.cachedBalance.toString()).plus(amount);
      const updated = await tx.wallet.update({
        where: { id: wallet.id },
        data: { cachedBalance: newBalance.toFixed(0) },
      });
      return { wallet: updated, transaction, deduplicated: false };
    });
  }

  /**
   * Cheque charge: chequeAmount ÷ 1.12. Not eligible for referral commission.
   */
  async chargeCheque(
    userId: string,
    chequeAmountToman: Decimal.Value,
    idempotencyKey: string,
    actorId: string,
  ) {
    const chequeAmount = new Decimal(chequeAmountToman);
    if (chequeAmount.lte(0)) {
      throw new BadRequestException('مبلغ چک باید بزرگ‌تر از صفر باشد');
    }

    const creditAmount = this.pricing.calculateWalletChargeFromCheque(chequeAmount);

    return this.prisma.$transaction(async (tx: any) => {
      const wallet = await this.getOrCreateWallet(tx, userId);
      const { transaction, deduplicated } = await this.ledger.postTransaction(tx, {
        idempotencyKey,
        type: 'WALLET_CHARGE_CHEQUE',
        description: `شارژ چکی کیف پول (مبلغ چک: ${chequeAmount.toFixed(0)} ÷ 1.12)`,
        referenceType: 'WALLET',
        referenceId: wallet.id,
        createdById: actorId,
        entries: [
          {
            accountCode: 'CHEQUE_CLEARING',
            direction: 'DEBIT',
            amount: creditAmount.toFixed(0),
          },
          {
            walletId: wallet.id,
            accountCode: 'CUSTOMER_WALLET',
            direction: 'CREDIT',
            amount: creditAmount.toFixed(0),
          },
        ],
      });

      if (deduplicated) return { wallet, transaction, deduplicated: true };

      const newBalance = new Decimal(wallet.cachedBalance.toString()).plus(creditAmount);
      const updated = await tx.wallet.update({
        where: { id: wallet.id },
        data: { cachedBalance: newBalance.toFixed(0) },
      });
      return {
        wallet: updated,
        transaction,
        creditedAmountToman: creditAmount.toFixed(0),
        deduplicated: false,
      };
    });
  }

  /**
   * Purchase debit enforcing negative credit limit: newBalance >= -creditLimit.
   */
  async debitForPurchase(
    userId: string,
    amountToman: Decimal.Value,
    invoiceId: string,
    idempotencyKey: string,
    actorId: string,
  ) {
    const amount = new Decimal(amountToman);
    if (amount.lte(0)) throw new BadRequestException('مبلغ خرید نامعتبر است');

    return this.prisma.$transaction(async (tx: any) => {
      const wallet = await this.getOrCreateWallet(tx, userId);
      const currentBalance = new Decimal(wallet.cachedBalance.toString());
      const creditLimit = new Decimal(wallet.creditLimit.toString());
      const newBalance = currentBalance.minus(amount);
      const minAllowed = creditLimit.neg();

      if (newBalance.lt(minAllowed)) {
        throw new BadRequestException(
          `موجودی و سقف اعتبار منفی شما (${minAllowed.toFixed(0)} تومان) برای این خرید کافی نیست`,
        );
      }

      const { transaction, deduplicated } = await this.ledger.postTransaction(tx, {
        idempotencyKey,
        type: 'INVOICE_PAYMENT',
        description: `پرداخت فاکتور ${invoiceId} از کیف پول`,
        referenceType: 'INVOICE',
        referenceId: invoiceId,
        createdById: actorId,
        entries: [
          {
            walletId: wallet.id,
            accountCode: 'CUSTOMER_WALLET',
            direction: 'DEBIT',
            amount: amount.toFixed(0),
          },
          { accountCode: 'SALES_REVENUE', direction: 'CREDIT', amount: amount.toFixed(0) },
        ],
      });

      if (deduplicated) return { wallet, transaction, deduplicated: true };

      const updated = await tx.wallet.update({
        where: { id: wallet.id },
        data: { cachedBalance: newBalance.toFixed(0) },
      });
      return { wallet: updated, transaction, deduplicated: false };
    });
  }

  async updateCreditLimit(
    userId: string,
    creditLimitToman: Decimal.Value,
    adminId: string,
    reason?: string,
  ) {
    const limit = new Decimal(creditLimitToman);
    if (limit.lt(0)) {
      throw new BadRequestException('سقف اعتبار منفی باید عدد مثبت یا صفر باشد');
    }

    return this.prisma.$transaction(async (tx: any) => {
      const wallet = await this.getOrCreateWallet(tx, userId);
      const updated = await tx.wallet.update({
        where: { id: wallet.id },
        data: { creditLimit: limit.toFixed(0) },
      });
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: 'WALLET_CREDIT_LIMIT_UPDATED',
          entityType: 'Wallet',
          entityId: wallet.id,
          beforeData: { creditLimit: wallet.creditLimit.toString() },
          afterData: { creditLimit: limit.toFixed(0), reason },
        },
      });
      return updated;
    });
  }
}
