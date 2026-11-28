import { ArrowRight, Lock } from 'lucide-react';
import { LinkButton } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Alert, Badge } from '@/src/components/ui/Feedback';
import { PageContainer, PageHeader } from '@/src/components/ui/Typography';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';

export function LoginPage() {
  useDocumentTitle('Login');

  return (
    <div>
      <PageHeader
        eyebrow="Account Access · Phase 2 Foundation"
        title="Sign in to Odisha Explorer AI"
        description="Account authentication will allow returning travellers to open saved Odisha itineraries and continue planning across devices."
      />

      <PageContainer className="py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <Alert tone="warning" title="Authentication is not yet enabled">
              User sign-in and session management are scheduled for a later phase. You do not need
              an account to browse destinations or explore the platform today.
            </Alert>
          </div>

          <Card className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-ivory text-forest">
                  <Lock className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <h2 className="font-display text-xl font-semibold text-charcoal sm:text-2xl">
                  Returning traveller sign-in
                </h2>
              </div>
              <Badge tone="neutral">Coming in a later phase</Badge>
            </div>

            <p className="text-sm leading-relaxed text-charcoal-muted">
              Once authentication is introduced, you will be able to sign in here to sync saved
              Odisha trips, revisit budget estimates, and manage travel preferences. No login
              credentials are collected or stored in Phase 2.
            </p>

            <div className="flex flex-wrap items-center gap-3 border-t border-border-subtle pt-4">
              <LinkButton to="/destinations" variant="primary" size="md">
                Explore Destinations
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
              <LinkButton to="/register" variant="secondary" size="md">
                View Registration Info
              </LinkButton>
              <LinkButton to="/" variant="text" size="sm">
                Return to Home
              </LinkButton>
            </div>
          </Card>
        </div>
      </PageContainer>
    </div>
  );
}
