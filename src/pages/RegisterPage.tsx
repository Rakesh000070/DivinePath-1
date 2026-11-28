import { ArrowRight, UserPlus } from 'lucide-react';
import { LinkButton } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Alert, Badge } from '@/src/components/ui/Feedback';
import { PageContainer, PageHeader } from '@/src/components/ui/Typography';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';

export function RegisterPage() {
  useDocumentTitle('Create Account');

  return (
    <div>
      <PageHeader
        eyebrow="Account Registration · Phase 2 Foundation"
        title="Create an Odisha Explorer AI account"
        description="Registering an account in a future phase will let you bookmark Odisha destinations, save personalized itineraries, and revisit trip budgets."
      />

      <PageContainer className="py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <Alert tone="warning" title="Account registration is scheduled for a later phase">
              User accounts and persistent database storage are intentionally excluded from Phase 2.
              No personal credentials or profile records are created here yet.
            </Alert>
          </div>

          <Card className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-ivory text-forest">
                  <UserPlus className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <h2 className="font-display text-xl font-semibold text-charcoal sm:text-2xl">
                  What accounts will unlock
                </h2>
              </div>
              <Badge tone="neutral">Coming in a later phase</Badge>
            </div>

            <ul className="space-y-2 text-sm leading-relaxed text-charcoal-muted">
              <li>• Save multiple Odisha itineraries in your personal My Trips workspace.</li>
              <li>• Preserve destination shortlists and estimated trip budgets across sessions.</li>
              <li>• Pick up where you left off across mobile, tablet, and desktop devices.</li>
            </ul>

            <div className="flex flex-wrap items-center gap-3 border-t border-border-subtle pt-4">
              <LinkButton to="/destinations" variant="primary" size="md">
                Explore Destinations
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
              <LinkButton to="/login" variant="secondary" size="md">
                Go to Login Page
              </LinkButton>
              <LinkButton to="/my-trips" variant="text" size="sm">
                Preview My Trips
              </LinkButton>
            </div>
          </Card>
        </div>
      </PageContainer>
    </div>
  );
}
