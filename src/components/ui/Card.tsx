import type { HTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Plus } from 'lucide-react';
import { NotchedProjectCard } from '@/components/ui/notched-project-card';
import { useTripDraft } from '@/src/lib/tripDraft';
import type { Destination } from '@/src/types/destination';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padded?: boolean;
  interactive?: boolean;
}

export function Card({
  children,
  padded = true,
  interactive = false,
  className = '',
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        'rounded-[var(--radius-lg)] border border-border-subtle bg-surface',
        padded ? 'p-5 sm:p-6' : '',
        interactive
          ? 'transition-colors duration-200 hover:border-border-strong'
          : '',
        className,
      ]
        .join(' ')
        .trim()}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface DestinationCardProps {
  destination: Destination;
  surface?: string;
  showTripAction?: boolean;
}

export function DestinationCard({
  destination,
  surface = 'var(--color-background)',
  showTripAction = true,
}: DestinationCardProps) {
  const { isInDraft, toggleDestination } = useTripDraft();
  const isAdded = isInDraft(destination.slug);

  return (
    <article className="flex h-full flex-col justify-between gap-2.5">
      <NotchedProjectCard
        href={`/destinations/${destination.slug}`}
        title={destination.name}
        description={destination.shortDescription}
        meta={`${destination.location} · ${destination.categoryLabel} · ${destination.budgetTierLabel}`}
        image={destination.image}
        imageAlt={destination.imageAlt}
        fallbackSubtitle={destination.region}
        aspectClass="aspect-[16/10]"
        surface={surface}
        accent="#C66A43"
        accentForeground="#FFFFFF"
      />

      {showTripAction && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle/80 pt-2.5">
          <span className="text-xs font-medium text-charcoal-muted">
            Suggested: {destination.suggestedDuration}
          </span>

          <div className="flex items-center gap-2.5">
            {isAdded && (
              <Link
                to="/plan-trip"
                className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta-dark hover:underline underline-offset-4"
              >
                <span>Open Planner</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            )}

            <button
              type="button"
              aria-pressed={isAdded}
              aria-label={
                isAdded
                  ? `Remove ${destination.name} from My Trip`
                  : `Add ${destination.name} to My Trip`
              }
              onClick={() => toggleDestination(destination.slug)}
              className={[
                'inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-md)] border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer',
                isAdded
                  ? 'border-forest bg-forest text-ivory hover:bg-forest-hover'
                  : 'border-border-strong bg-surface text-forest hover:border-forest hover:bg-ivory-muted',
              ].join(' ')}
            >
              {isAdded ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Added to Trip</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add to My Trip</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
