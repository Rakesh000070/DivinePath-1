import type { ReactNode } from 'react';

export interface PageContainerProps {
  children: ReactNode;
  className?: string;
  narrow?: boolean;
}

export function PageContainer({
  children,
  className = '',
  narrow = false,
}: PageContainerProps) {
  return (
    <div
      className={`mx-auto w-full px-4 sm:px-6 lg:px-8 ${
        narrow ? 'max-w-4xl' : 'max-w-[var(--spacing-container)]'
      } ${className}`.trim()}
    >
      {children}
    </div>
  );
}

export interface SectionProps {
  id?: string;
  children: ReactNode;
  className?: string;
  surface?: 'ivory' | 'white' | 'forest';
}

const SECTION_SURFACES = {
  ivory: 'bg-ivory text-charcoal',
  white: 'bg-surface text-charcoal border-y border-border-subtle',
  forest: 'bg-forest text-ivory',
};

export function Section({
  id,
  children,
  className = '',
  surface = 'ivory',
}: SectionProps) {
  return (
    <section
      id={id}
      className={`py-10 sm:py-12 lg:py-14 ${SECTION_SURFACES[surface]} ${className}`.trim()}
    >
      {children}
    </section>
  );
}

export interface SectionHeaderProps {
  headingId?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  dark?: boolean;
}

export function SectionHeader({
  headingId,
  eyebrow,
  title,
  description,
  action,
  dark = false,
}: SectionHeaderProps) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 md:mb-8 md:flex-row md:items-end">
      <div className="max-w-2xl space-y-1.5">
        {eyebrow && (
          <p
            className={`text-xs font-semibold tracking-wide ${
              dark ? 'text-gold' : 'text-terracotta-dark'
            }`}
          >
            {eyebrow}
          </p>
        )}
        <h2
          id={headingId}
          className={`font-display text-2xl font-semibold leading-tight sm:text-3xl ${
            dark ? 'text-ivory' : 'text-charcoal'
          }`}
        >
          {title}
        </h2>
        {description && (
          <p
            className={`text-sm leading-relaxed sm:text-base ${
              dark ? 'text-ivory/82' : 'text-charcoal-muted'
            }`}
          >
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: ReactNode;
}

export function PageHeader({ eyebrow, title, description, actions }: PageHeaderProps) {
  return (
    <div className="border-b border-border-subtle bg-surface py-7 sm:py-9">
      <PageContainer>
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-3xl space-y-2">
            {eyebrow && (
              <p className="text-xs font-semibold tracking-wide text-terracotta-dark">{eyebrow}</p>
            )}
            <h1 className="font-display text-2xl font-semibold leading-tight text-charcoal sm:text-3xl lg:text-4xl">
              {title}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
              {description}
            </p>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>}
        </div>
      </PageContainer>
    </div>
  );
}
