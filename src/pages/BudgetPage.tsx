import { ArrowRight, BedDouble, Bus, Ticket, Utensils } from 'lucide-react';
import { LinkButton } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Alert, Badge } from '@/src/components/ui/Feedback';
import { PageContainer, PageHeader } from '@/src/components/ui/Typography';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';

const COST_CATEGORIES = [
  {
    icon: BedDouble,
    title: 'Accommodation tiers',
    description:
      'Compare estimated stays across budget guesthouses, mid-range city hotels, coastal resorts, and forest eco-camps.',
  },
  {
    icon: Bus,
    title: 'Inter-city & local transport',
    description:
      'Factor in realistic transit modes—including rail connections, state buses, shared transport, or private day cabs.',
  },
  {
    icon: Utensils,
    title: 'Regional dining & snacks',
    description:
      'Estimate daily meals from local Odia thalis and temple towns to coastal dining without hidden assumptions.',
  },
  {
    icon: Ticket,
    title: 'Sightseeing & guided experiences',
    description:
      'Account for heritage monuments, Chilika boat rides, sanctuary entry permits, and craft village visits.',
  },
];

export function BudgetPage() {
  useDocumentTitle('Budget Calculator');

  return (
    <div>
      <PageHeader
        eyebrow="Budget Tool · Phase 2 Foundation"
        title="Odisha trip budget calculator"
        description="Plan transparent, category-by-category travel cost estimates tailored to your trip length, group size, and comfort level."
        actions={
          <>
            <LinkButton to="/destinations" variant="primary" size="md">
              Explore Destinations
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
            <LinkButton to="/plan-trip" variant="secondary" size="md">
              Trip Planner
            </LinkButton>
          </>
        }
      />

      <PageContainer className="py-8 sm:py-10 space-y-6">
        <Alert tone="warning" title="Interactive budget calculations are not yet enabled">
          The Budget Calculator is scheduled for an upcoming phase. Once implemented, all figures
          will be clearly labeled as planning estimates rather than live hotel, rail, or ticket
          booking prices.
        </Alert>

        <section aria-labelledby="budget-categories-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="budget-categories-heading"
              className="font-display text-xl font-semibold text-charcoal sm:text-2xl"
            >
              Planned estimation breakdown
            </h2>
            <Badge tone="gold">Scheduled for later phase</Badge>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {COST_CATEGORIES.map((category) => {
              const Icon = category.icon;
              return (
                <Card key={category.title} className="space-y-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-ivory text-forest">
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-charcoal">
                    {category.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-charcoal-muted">
                    {category.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>
      </PageContainer>
    </div>
  );
}
