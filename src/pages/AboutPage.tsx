import { ArrowRight, Compass, Layers, ShieldCheck } from 'lucide-react';
import { LinkButton } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { PageContainer, PageHeader } from '@/src/components/ui/Typography';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';

const PRINCIPLES = [
  {
    icon: Compass,
    title: 'Grounded in Odisha geography',
    description:
      'From the Kalinga stone temples of Bhubaneswar, Puri, and Konark to Chilika’s wetlands, Similipal’s sal forests, and Daringbadi’s highland ridges, we organize travel around authentic regional circuits.',
  },
  {
    icon: ShieldCheck,
    title: 'Honest, transparent travel guidance',
    description:
      'We avoid fabricated live prices, guessed opening hours, or invented transport schedules. Upcoming cost tools will clearly distinguish planning estimates from live booking rates.',
  },
  {
    icon: Layers,
    title: 'Built carefully, phase by phase',
    description:
      'Phase 2 establishes an accessible, cohesive UI foundation and curated destination discovery before introducing itinerary generation, budget modeling, and persistent accounts in later phases.',
  },
];

export function AboutPage() {
  useDocumentTitle('About');

  return (
    <div>
      <PageHeader
        eyebrow="About the Platform"
        title="Thoughtful travel planning for Odisha"
        description="Odisha Explorer AI is being built to make discovering India’s best-kept cultural and natural treasure clearer, calmer, and easier to budget."
        actions={
          <LinkButton to="/destinations" variant="primary" size="md">
            Explore Destinations
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LinkButton>
        }
      />

      <PageContainer className="py-8 sm:py-10 space-y-6">
        <div className="grid gap-5 md:grid-cols-3">
          {PRINCIPLES.map((principle) => {
            const Icon = principle.icon;
            return (
              <Card key={principle.title} className="space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-ivory text-forest">
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <h2 className="font-display text-lg font-semibold text-charcoal sm:text-xl">
                  {principle.title}
                </h2>
                <p className="text-sm leading-relaxed text-charcoal-muted">
                  {principle.description}
                </p>
              </Card>
            );
          })}
        </div>

        <Card className="grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="space-y-2 lg:col-span-8">
            <p className="text-xs font-semibold text-terracotta-dark">Platform Roadmap</p>
            <h2 className="font-display text-xl font-semibold text-charcoal sm:text-2xl">
              Current stage: Phase 2 UI Foundation
            </h2>
            <p className="text-sm leading-relaxed text-charcoal-muted">
              Today’s release delivers the design system, responsive global navigation, curated
              Odisha destination directory, detailed location guides, and structured placeholder
              routes. AI-assisted itinerary planning, interactive budget estimates, and user
              accounts will follow in subsequent phases.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
            <LinkButton to="/plan-trip" variant="primary" size="md">
              Trip Planner Preview
            </LinkButton>
            <LinkButton to="/contact" variant="secondary" size="md">
              Contact Us
            </LinkButton>
          </div>
        </Card>
      </PageContainer>
    </div>
  );
}
