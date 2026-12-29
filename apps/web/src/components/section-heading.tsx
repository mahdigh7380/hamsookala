import Link from 'next/link';
import { Icon } from './icons';

export function SectionHeading({
  eyebrow,
  title,
  description,
  href,
  linkLabel,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="mb-2 text-xs font-extrabold tracking-wide text-accent-600">{eyebrow}</p>}
        <h2 className="section-title">{title}</h2>
        {description && <p className="section-sub max-w-2xl">{description}</p>}
      </div>
      {href && linkLabel && (
        <Link href={href} className="btn-ghost shrink-0 !py-2">
          {linkLabel}
          <Icon name="arrow-left" className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}
