import Link from 'next/link';
import { Icon } from '@/components/icons';

export default function NotFound() {
  return <main className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center"><span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-700"><Icon name="search" className="h-8 w-8" /></span><h1 className="mt-6 text-3xl font-black text-ink">صفحه پیدا نشد</h1><p className="mt-3 text-sm leading-7 text-muted">آدرس موردنظر وجود ندارد یا جابه‌جا شده است.</p><Link href="/" className="btn-primary mt-6">بازگشت به صفحه اصلی <Icon name="arrow-left" className="h-4 w-4" /></Link></main>;
}
