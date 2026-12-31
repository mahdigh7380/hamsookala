import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './common/prisma/prisma.module';
import { RedisModule } from './common/redis/redis.module';
import {
  JwtAuthGuard,
  MembershipStatusGuard,
  PermissionsGuard,
  RolesGuard,
} from './common/guards/auth.guards';
import { HealthModule } from './modules/health/health.module';
import { AuthModule } from './modules/auth/auth.module';
import { RbacModule } from './modules/rbac/rbac.module';
import { PricingModule } from './modules/pricing/pricing.module';
import { ExchangeRateModule } from './modules/exchange-rate/exchange-rate.module';
import { ProductsModule } from './modules/products/products.module';
import { CatalogImportModule } from './modules/catalog-import/catalog-import.module';
import { ContentModule } from './modules/content/content.module';
import { UsersModule } from './modules/users/users.module';
import { ReferralModule } from './modules/referral/referral.module';
import { CommissionModule } from './modules/commission/commission.module';
import { LedgerModule } from './modules/ledger/ledger.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { OrdersModule } from './modules/orders/orders.module';
import { RewardModule } from './modules/rewards/reward.module';
import { AdminDataModule } from './modules/admin-data/admin-data.module';
import { TelegramIntegrationModule } from './modules/telegram-integration/telegram-integration.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 100,
      },
    ]),
    PrismaModule,
    RedisModule,
    HealthModule,
    AuthModule,
    RbacModule,
    PricingModule,
    ExchangeRateModule,
    ProductsModule,
    CatalogImportModule,
    ContentModule,
    UsersModule,
    ReferralModule,
    CommissionModule,
    LedgerModule,
    WalletModule,
    PaymentsModule,
    OrdersModule,
    RewardModule,
    AdminDataModule,
    TelegramIntegrationModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: MembershipStatusGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
