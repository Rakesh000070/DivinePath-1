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
      'We avoid fabricated live prices, guessed opening hours, or invented weather numbers. Deterministic INR budget tables clearly distinguish planning estimates from live booking rates.',
  },
  {
    icon: Layers,
    title: 'Resilient by design',
    description:
      'Maps, live weather forecasts, and AI itinerary generation run through isolated services with clear fallbacks—so destination discovery, deterministic budgeting, and saved trips stay usable even when an external API is unavailable.',
  },
];

export function AboutPage() {
  useDocumentTitle('About');

  return (
    <div>
      <PageHeader
        eyebrow="About the Platform"
        title="Thoughtful travel planning for Odisha"
        description="Odisha Explorer AI makes discovering India’s eastern coastal, forest, and highland heritage clearer, calmer, and easier to budget."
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
            <p className="text-xs font-semibold text-terracotta-dark">Platform Capabilities</p>
            <h2 className="font-display text-xl font-semibold text-charcoal sm:text-2xl">
              End-to-end Odisha discovery &amp; planning
            </h2>
            <p className="text-sm leading-relaxed text-charcoal-muted">
              Explore 12 curated Odisha destinations with landmark maps and live weather forecasts,
              generate structured day-by-day itineraries with Gemini AI or sample templates,
              evaluate deterministic INR budgets, and save, edit, duplicate, or print private trips
              in My Trips.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
            <LinkButton to="/plan-trip" variant="primary" size="md">
              Open Trip Planner
            </LinkButton>
            <LinkButton to="/budget" variant="secondary" size="md">
              Budget Calculator
            </LinkButton>
          </div>
        </Card>
      </PageContainer>
    </div>
  );
}
