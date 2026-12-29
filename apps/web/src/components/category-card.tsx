import Link from 'next/link';
import type { Category } from '@/content/site';
import { Icon } from './icons';

const icons = ['layers', 'box', 'refresh', 'headset', 'sparkles', 'card', 'map-pin', 'grid'];

export function CategoryCard({ category, index }: { category: Category; index: number }) {
  return (
    <Link href={category.href} className="card card-hover group relative flex min-h-36 flex-col justify-end overflow-hidden p-4">
      <img src={category.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/25 to-transparent" />
      <div className="relative flex items-end justify-between gap-2 text-white">
        <div>
          <span className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 backdrop-blur"><Icon name={icons[index % icons.length]} className="h-4 w-4" /></span>
          <h3 className="text-sm font-extrabold sm:text-base">{category.name}</h3>
        </div>
        <Icon name="arrow-left" className="h-4 w-4 text-white/70 transition group-hover:-translate-x-1 group-hover:text-white" />
      </div>
    </Link>
  );
}
