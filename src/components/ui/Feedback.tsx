import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Compass, Info, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export type BadgeTone = 'neutral' | 'forest' | 'terracotta' | 'gold';

const BADGE_STYLES: Record<BadgeTone, string> = {
  neutral: 'border-border-subtle bg-ivory-muted text-charcoal-muted',
  forest: 'border-forest/20 bg-forest/8 text-forest',
  terracotta: 'border-terracotta/30 bg-terracotta/10 text-terracotta-dark',
  gold: 'border-gold/50 bg-gold-soft/40 text-charcoal',
};

export interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}

export function Badge({ children, tone = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${BADGE_STYLES[tone]} ${className}`.trim()}
    >
      {children}
    </span>
  );
}

export type AlertTone = 'info' | 'warning' | 'error' | 'success';

const ALERT_STYLES: Record<AlertTone, { wrapper: string; icon: typeof Info; label: string }> = {
  info: {
    wrapper: 'border-forest/25 bg-surface text-charcoal',
    icon: Info,
    label: 'Notice',
  },
  warning: {
    wrapper: 'border-gold bg-ivory-muted text-charcoal',
    icon: AlertCircle,
    label: 'Planned feature',
  },
  error: {
    wrapper: 'border-status-error/40 bg-surface text-charcoal',
    icon: AlertCircle,
    label: 'Error',
  },
  success: {
    wrapper: 'border-status-success/35 bg-surface text-charcoal',
    icon: CheckCircle2,
    label: 'Confirmed',
  },
};

export interface AlertProps {
  tone?: AlertTone;
  title: string;
  children: ReactNode;
  className?: string;
}

export function Alert({ tone = 'info', title, children, className = '' }: AlertProps) {
  const style = ALERT_STYLES[tone];
  const Icon = style.icon;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-[var(--radius-md)] border p-3.5 sm:p-4 ${style.wrapper} ${className}`.trim()}
    >
      <Icon
        className={`mt-0.5 h-4.5 w-4.5 shrink-0 ${
          tone === 'error'
            ? 'text-status-error'
            : tone === 'warning'
              ? 'text-terracotta-dark'
              : tone === 'success'
                ? 'text-status-success'
                : 'text-forest'
        }`}
        aria-hidden="true"
      />
      <div className="space-y-0.5 text-sm">
        <p className="font-semibold text-charcoal">
          <span className="sr-only">{style.label}: </span>
          {title}
        </p>
        <div className="leading-relaxed text-charcoal-muted">{children}</div>
      </div>
    </div>
  );
}

export interface LoadingStateProps {
  label?: string;
  cards?: number;
}

export function LoadingState({
  label = 'Loading Odisha travel guide content...',
  cards = 3,
}: LoadingStateProps) {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="text-sm font-medium text-charcoal-muted">{label}</p>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, index) => (
          <div
            key={index}
            aria-hidden="true"
            className="overflow-hidden rounded-[var(--radius-lg)] border border-border-subtle bg-surface"
          >
            <div className="aspect-[16/10] animate-pulse bg-ivory-muted" />
            <div className="space-y-2.5 p-4 sm:p-5">
              <div className="h-3 w-2/5 animate-pulse rounded bg-ivory-muted" />
              <div className="h-5 w-3/4 animate-pulse rounded bg-ivory-muted" />
              <div className="h-4 w-full animate-pulse rounded bg-ivory-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-border-subtle bg-surface px-6 py-10 text-center sm:px-8">
      <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-ivory text-forest">
        {icon ?? <Compass className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h2 className="font-display text-xl font-semibold text-charcoal sm:text-2xl">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-charcoal-muted">{description}</p>
      {action && <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  secondaryAction?: ReactNode;
}

export function ErrorState({
  title = 'Something interrupted this view',
  description = 'We could not render this section as expected. You can try again or return to the homepage.',
  onRetry,
  retryLabel = 'Try again',
  secondaryAction,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-status-error/35 bg-surface px-6 py-10 text-center sm:px-8"
    >
      <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-status-error/30 bg-ivory text-status-error">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="font-display text-xl font-semibold text-charcoal sm:text-2xl">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-charcoal-muted">{description}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <Button variant="primary" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {retryLabel}
          </Button>
        )}
        {secondaryAction}
      </div>
    </div>
  );
}
