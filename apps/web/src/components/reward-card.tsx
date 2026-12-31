import { Icon } from './icons';
import { money } from '@/lib/order-labels';

export interface RewardProgress {
  enabled?: boolean;
  eligible?: boolean;
  claimed?: boolean;
  orderTotalToman?: string | number;
  thresholdToman?: string | number;
  rewardToman?: string | number;
  remainingToThresholdToman?: string | number;
  period?: string;
  windowDays?: number;
  windowStart?: string;
  windowEnd?: string;
  canClaim?: boolean;
  claimedAt?: string;
  nextRewardAt?: string;
}

export function RewardCard({
  reward,
  onEvaluate,
  busy = false,
  preview = false,
}: {
  reward?: RewardProgress | null;
  onEvaluate?: () => void;
  busy?: boolean;
  preview?: boolean;
}) {
  const total = Number(reward?.orderTotalToman || 0);
  const threshold = Number(reward?.thresholdToman || 0);
  const rewardAmount = Number(reward?.rewardToman || 0);
  const progress = threshold > 0 ? Math.min(100, Math.max(0, (total / threshold) * 100)) : total > 0 ? 100 : 0;
  const status = reward?.claimed
    ? 'جایزه این چرخه به کیف پول شما اضافه شد'
    : reward?.canClaim || reward?.eligible
      ? 'شما واجد شرایط دریافت جایزه هستید'
      : reward?.enabled === false
        ? 'طرح پاداش فعلا غیرفعال است'
        : 'برای دریافت جایزه، سقف خرید ۳۰ روزه را کامل کنید';

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-brand-950 via-brand-800 to-brand-600 p-6 text-white shadow-card-hover sm:p-8" aria-label="طرح پاداش ۳۰ روزه">
      <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-accent-400/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-1/3 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-brand-100"><Icon name="sparkles" className="h-4 w-4 text-accent-300" /> طرح وفاداری ۳۰ روزه</span>
            <h2 className="mt-4 text-2xl font-black sm:text-3xl">خرید بیشتر، جایزه بیشتر</h2>
            <p className="mt-2 max-w-xl text-sm leading-7 text-brand-100">مبلغ سفارش‌های تکمیل‌شده شما در ۳۰ روز گذشته جمع می‌شود و با رسیدن به سقف تعیین‌شده، اعتبار کیف پول دریافت می‌کنید.</p>
          </div>
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-accent-300"><Icon name="star" className="h-8 w-8" /></span>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/15 bg-white/10 p-4"><p className="text-xs text-brand-100">خرید ۳۰ روز گذشته</p><strong className="mt-2 block text-lg font-black">{money(total)} تومان</strong></div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-4"><p className="text-xs text-brand-100">سقف ۳۰ روزه</p><strong className="mt-2 block text-lg font-black">{money(threshold)} تومان</strong></div>
          <div className="rounded-2xl border border-accent-300/30 bg-accent-500/20 p-4"><p className="text-xs text-accent-200">جایزه شما</p><strong className="mt-2 block text-lg font-black text-white">{money(rewardAmount)} تومان</strong></div>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between text-xs text-brand-100"><span>پیشرفت تا جایزه</span><span>{Math.round(progress)}٪</span></div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-gradient-to-l from-accent-300 to-accent-500 transition-all" style={{ width: `${progress}%` }} /></div>
          <p className="mt-3 text-sm font-semibold text-white">{status}</p>
          {!reward?.claimed && !reward?.eligible && reward?.enabled !== false && <p className="mt-1 text-xs text-brand-100">{money(reward?.remainingToThresholdToman)} تومان دیگر تا سقف باقی مانده است.</p>}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {onEvaluate && !preview && <button type="button" disabled={busy} onClick={onEvaluate} className="rounded-xl bg-white px-5 py-2.5 text-sm font-black text-brand-800 transition hover:bg-brand-50 disabled:opacity-60">{busy ? 'در حال بررسی…' : 'بررسی و دریافت جایزه'}</button>}
          {preview && <span className="rounded-xl bg-white/10 px-4 py-2 text-xs text-brand-100">پیش‌نمایش گرافیکی جایزه</span>}
          {reward?.windowStart && reward?.windowEnd && <span className="text-xs text-brand-200">۳۰ روز گذشته: {new Date(reward.windowStart).toLocaleDateString('fa-IR')} تا {new Date(reward.windowEnd).toLocaleDateString('fa-IR')}</span>}
          {reward?.nextRewardAt && <span className="text-xs text-brand-200">امکان بررسی جایزه بعدی: {new Date(reward.nextRewardAt).toLocaleDateString('fa-IR')}</span>}
        </div>
      </div>
    </section>
  );
}
