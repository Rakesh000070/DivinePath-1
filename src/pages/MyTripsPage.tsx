import { ArrowRight, Bookmark } from 'lucide-react';
import { LinkButton } from '@/src/components/ui/Button';
import { Alert, EmptyState } from '@/src/components/ui/Feedback';
import { PageContainer, PageHeader } from '@/src/components/ui/Typography';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';

export function MyTripsPage() {
  useDocumentTitle('My Trips');

  return (
    <div>
      <PageHeader
        eyebrow="Saved Itineraries · Phase 2 Foundation"
        title="My Trips"
        description="Your dedicated space to revisit saved Odisha itineraries, compare travel routes, and review estimated trip budgets."
        actions={
          <LinkButton to="/destinations" variant="primary" size="md">
            Explore Destinations
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LinkButton>
        }
      />

      <PageContainer className="py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <Alert tone="warning" title="Saved trip persistence is scheduled for a later phase">
              Trip storage and account syncing are not active in Phase 2, so no fabricated
              itineraries are displayed here.
            </Alert>
          </div>

          <div className="lg:col-span-7">
            <EmptyState
              icon={<Bookmark className="h-5 w-5" aria-hidden="true" />}
              title="No saved trips yet"
              description="Once itinerary creation and trip persistence are enabled in upcoming phases, every Odisha route you save will appear here for easy review."
              action={
                <>
                  <LinkButton to="/destinations" variant="primary" size="md">
                    Explore Destinations
                  </LinkButton>
                  <LinkButton to="/plan-trip" variant="secondary" size="md">
                    View Trip Planner
                  </LinkButton>
                </>
              }
            />
          </div>
        </div>
      </PageContainer>
    </div>
  );
}
