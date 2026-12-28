import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import Decimal from 'decimal.js';
import { PrismaService } from '../../common/prisma/prisma.service';

export interface LedgerEntryDraft {
  walletId?: string | null;
  accountCode: string;
  direction: 'DEBIT' | 'CREDIT';
  amount: Decimal.Value;
}

export interface PostTransactionInput {
  idempotencyKey: string;
  type: string;
  description: string;
  referenceType?: string;
  referenceId?: string;
  reversesTxId?: string;
  createdById?: string;
  entries: LedgerEntryDraft[];
}

@Injectable()
export class LedgerService {
  constructor(private readonly prisma: PrismaService) {}

  assertBalanced(entries: LedgerEntryDraft[]) {
    if (entries.length < 2) {
      throw new BadRequestException('سند حسابداری باید حداقل دو ردیف بدهکار و بستانکار داشته باشد');
    }

    let totalDebit = new Decimal(0);
    let totalCredit = new Decimal(0);

    for (const entry of entries) {
      const amt = new Decimal(entry.amount);
      if (amt.lte(0)) {
        throw new BadRequestException('مبلغ هر ردیف سند باید بزرگ‌تر از صفر باشد');
      }
      if (entry.direction === 'DEBIT') totalDebit = totalDebit.plus(amt);
      else totalCredit = totalCredit.plus(amt);
    }

    if (!totalDebit.eq(totalCredit)) {
      throw new BadRequestException(
        `سند حسابداری تراز نیست (بدهکار: ${totalDebit.toFixed(0)}، بستانکار: ${totalCredit.toFixed(0)})`,
      );
    }
  }

  async postTransaction(txClient: any, input: PostTransactionInput) {
    this.assertBalanced(input.entries);

    const existing = await txClient.ledgerTransaction.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: { entries: true },
    });
    if (existing) {
      return { transaction: existing, deduplicated: true };
    }

    const transaction = await txClient.ledgerTransaction.create({
      data: {
        idempotencyKey: input.idempotencyKey,
        type: input.type,
        description: input.description,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        reversesTxId: input.reversesTxId,
        createdById: input.createdById,
        entries: {
          create: input.entries.map((e) => ({
            walletId: e.walletId ?? null,
            accountCode: e.accountCode,
            direction: e.direction,
            amount: new Decimal(e.amount).toFixed(0),
          })),
        },
      },
      include: { entries: true },
    });

    return { transaction, deduplicated: false };
  }

  async reverseTransaction(txId: string, reason: string, actorId: string) {
    const original = await this.prisma.ledgerTransaction.findUnique({
      where: { id: txId },
      include: { entries: true },
    });
    if (!original) throw new NotFoundException('تراکنش اصلی یافت نشد');
    if (original.reversesTxId) {
      throw new BadRequestException('امکان ثبت سند معکوس روی یک سند معکوس وجود ندارد');
    }

    const reversedEntries: LedgerEntryDraft[] = original.entries.map((e: any) => ({
      walletId: e.walletId,
      accountCode: e.accountCode,
      direction: e.direction === 'DEBIT' ? 'CREDIT' : 'DEBIT',
      amount: e.amount.toString(),
    }));

    return this.prisma.$transaction(async (tx: any) => {
      return this.postTransaction(tx, {
        idempotencyKey: `reversal:${txId}`,
        type: 'REVERSAL',
        description: `سند معکوس بابت: ${reason}`,
        referenceType: original.referenceType ?? undefined,
        referenceId: original.referenceId ?? undefined,
        reversesTxId: txId,
        createdById: actorId,
        entries: reversedEntries,
      });
    });
  }
}
