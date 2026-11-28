import { ArrowRight, Compass } from 'lucide-react';
import { LinkButton } from '@/src/components/ui/Button';
import { PageContainer } from '@/src/components/ui/Typography';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page Not Found');

  return (
    <PageContainer narrow className="py-12 sm:py-16">
      <div className="rounded-[var(--radius-lg)] border border-border-subtle bg-surface px-6 py-10 text-center sm:px-10">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-ivory text-forest">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </div>

        <p className="font-mono text-sm font-medium text-terracotta-dark tabular-nums">404</p>
        <h1 className="mt-1.5 font-display text-2xl font-semibold text-charcoal sm:text-3xl">
          This trail leads off the map
        </h1>
        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-charcoal-muted">
          The page you requested could not be found in Odisha Explorer AI. Return to the homepage
          or browse curated destinations across Odisha.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <LinkButton to="/" variant="primary" size="md">
            Return to Home
          </LinkButton>
          <LinkButton to="/destinations" variant="secondary" size="md">
            Explore Destinations
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LinkButton>
        </div>
      </div>
    </PageContainer>
  );
}
