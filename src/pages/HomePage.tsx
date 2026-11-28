import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Compass,
  Landmark,
  Mountain,
  Palette,
  Sparkles,
  Trees,
  Waves,
} from 'lucide-react';
import { Tabs, type Tab } from '@/components/ui/vercel-tabs';
import { LinkButton } from '@/src/components/ui/Button';
import { Card, DestinationCard } from '@/src/components/ui/Card';
import { DestinationImage } from '@/src/components/ui/DestinationImage';
import { PageContainer, Section, SectionHeader } from '@/src/components/ui/Typography';
import {
  DESTINATIONS,
  FAQ_ITEMS,
  HERO_MEDIA,
  HOW_IT_WORKS_STEPS,
  TOURISM_CATEGORIES,
  TRAVEL_INSPIRATION,
  type TourismCategorySlug,
} from '@/src/data/odishaData';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';

const FEATURED_TABS: Tab[] = [
  { id: 'all', label: 'All featured' },
  { id: 'heritage', label: 'Temples & heritage' },
  { id: 'nature', label: 'Nature & highlands' },
];

const CATEGORY_ICONS: Record<TourismCategorySlug, typeof Landmark> = {
  'temples-pilgrimage': Landmark,
  'heritage-architecture': Compass,
  'beaches-coastlines': Waves,
  'wildlife-nature': Trees,
  'waterfalls-hills': Mountain,
  'arts-crafts-culture': Palette,
};

export function HomePage() {
  useDocumentTitle();
  const [openFaqId, setOpenFaqId] = useState<string>('');
  const [heroImgError, setHeroImgError] = useState(false);
  const [featuredTab, setFeaturedTab] = useState<string>('all');

  const featuredDestinations = DESTINATIONS.filter((destination) => {
    if (!destination.featured) return false;
    if (featuredTab === 'heritage') {
      return (
        destination.category === 'temples-pilgrimage' ||
        destination.category === 'heritage-architecture'
      );
    }
    if (featuredTab === 'nature') {
      return (
        destination.category === 'wildlife-nature' ||
        destination.category === 'waterfalls-hills'
      );
    }
    return true;
  });
  const photoStories = TRAVEL_INSPIRATION.slice(0, 2);
  const editorialNotes = TRAVEL_INSPIRATION.slice(2);

  return (
    <>
      {/* A. Compact High-Impact Hero */}
      <section className="relative overflow-hidden bg-forest text-ivory">
        <div className="absolute inset-0">
          {!heroImgError ? (
            <img
              src={HERO_MEDIA.image}
              alt={HERO_MEDIA.alt}
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="sync"
              onError={() => setHeroImgError(true)}
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <div
              role="img"
              aria-label={HERO_MEDIA.alt}
              className="h-full w-full bg-gradient-to-br from-forest via-forest-soft to-charcoal"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#112F26]/92 via-[#173D32]/74 to-[#173D32]/32"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#112F26]/75 via-transparent to-[#112F26]/20"
          />
        </div>

        <PageContainer className="relative py-12 sm:py-16 lg:py-20">
          <div className="max-w-2xl space-y-4">
            <p className="font-sans text-xs font-semibold tracking-wide text-gold">
              Smart Odisha Travel Planner
            </p>

            <h1 className="font-display text-[clamp(2rem,4vw,3.35rem)] font-semibold leading-[1.08] tracking-tight text-ivory">
              Discover Odisha. Plan Smarter. Travel Better.
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-ivory/90 sm:text-base">
              Explore Kalinga temples, tranquil beaches, Chilika’s wetlands, biosphere forests,
              and Eastern Ghats highlands—then shape a personalized Odisha journey at your pace.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <LinkButton to="/plan-trip" variant="inverse" size="md">
                Plan My Trip
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
              <LinkButton
                to="/destinations"
                variant="terracotta"
                size="md"
                className="border border-ivory/25"
              >
                Explore Destinations
              </LinkButton>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* B. Featured Destinations */}
      <Section id="featured-destinations" surface="ivory">
        <PageContainer>
          <SectionHeader
            eyebrow="Curated Across Odisha"
            title="Featured destinations"
            description="Six signature heritage towns, coastlines, wetlands, forests, and highland escapes."
            action={
              <LinkButton to="/destinations" variant="secondary" size="sm">
                Explore all destinations
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
            }
          />

          <div className="mb-6">
            <Tabs
              tabs={FEATURED_TABS}
              activeTab={featuredTab}
              onTabChange={setFeaturedTab}
            />
          </div>

          <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
            {featuredDestinations.map((destination) => (
              <DestinationCard key={destination.slug} destination={destination} />
            ))}
          </div>
        </PageContainer>
      </Section>

      {/* C. Compact Tourism Categories */}
      <Section id="tourism-categories" surface="white">
        <PageContainer>
          <SectionHeader
            eyebrow="Browse by Interest"
            title="Explore Odisha by travel theme"
            description="Jump straight into matching destinations across coastal, central, northern, and highland Odisha."
          />

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {TOURISM_CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category.slug];
              return (
                <Link
                  key={category.slug}
                  to={`/destinations?category=${category.slug}`}
                  className="group flex h-full flex-col justify-between gap-3 rounded-[var(--radius-lg)] border border-border-subtle bg-ivory/60 p-4 sm:p-5 transition-colors duration-200 hover:border-forest hover:bg-ivory"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-surface text-forest transition-colors duration-200 group-hover:border-forest group-hover:bg-forest group-hover:text-ivory">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-semibold leading-snug text-charcoal group-hover:text-forest transition-colors">
                          {category.name}
                        </h3>
                        <p className="text-xs text-charcoal-muted">{category.editorialNote}</p>
                      </div>
                    </div>

                    <p className="line-clamp-2 text-sm leading-relaxed text-charcoal-muted">
                      {category.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-semibold text-forest">
                    <span>Filter destinations</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </PageContainer>
      </Section>

      {/* D. Concise How It Works */}
      <Section id="how-it-works" surface="forest">
        <PageContainer>
          <SectionHeader
            dark
            eyebrow="Three Clear Steps"
            title="How Odisha Explorer AI works"
            description="Move cleanly from early destination discovery to a paced, budget-aware itinerary."
            action={
              <LinkButton to="/plan-trip" variant="inverse" size="sm">
                View Trip Planner
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
            }
          />

          <ol className="grid gap-4 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <li
                key={step.number}
                className="space-y-2.5 rounded-[var(--radius-lg)] border border-ivory/15 bg-forest-hover/60 p-5"
              >
                <span className="inline-block font-mono text-xs font-medium text-gold tabular-nums">
                  {step.number}
                </span>
                <h3 className="font-display text-lg font-semibold leading-snug text-ivory sm:text-xl">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-ivory/82">{step.description}</p>
              </li>
            ))}
          </ol>

          <div className="mt-5 flex flex-col justify-between gap-3 rounded-[var(--radius-md)] border border-gold/30 bg-forest-hover/40 px-4 py-3 text-xs text-ivory/90 sm:flex-row sm:items-center sm:text-sm">
            <p className="flex items-start gap-2 leading-relaxed">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-ivory">Transparent planning:</strong> Combine
                AI-generated day-by-day Odisha schedules with deterministic INR cost estimates,
                route maps, and weather-aware tips.
              </span>
            </p>
            <Link
              to="/budget"
              className="text-xs font-semibold text-gold whitespace-nowrap hover:text-gold-soft underline underline-offset-4 sm:text-sm"
            >
              Open Budget Calculator
            </Link>
          </div>
        </PageContainer>
      </Section>

      {/* E. Balanced Travel Inspiration */}
      <Section id="travel-inspiration" surface="ivory">
        <PageContainer>
          <SectionHeader
            eyebrow="Editorial Journal"
            title="Odisha travel inspiration"
            description="Stories across Kalinga architecture, winter wetlands, living crafts, and Odia cuisine."
            action={
              <LinkButton to="/about" variant="text" size="sm">
                Our planning philosophy
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
            }
          />

          <div className="space-y-4">
            <div className="grid gap-5 md:grid-cols-2">
              {photoStories.map((story) => (
                <Card
                  key={story.id}
                  padded={false}
                  interactive
                  className="flex flex-col overflow-hidden"
                >
                  <DestinationImage
                    src={story.image}
                    alt={story.imageAlt ?? story.title}
                    fallbackTitle={story.title}
                    fallbackSubtitle={story.kicker}
                    aspectClass="aspect-[16/9]"
                  />
                  <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-terracotta-dark">{story.kicker}</p>
                      <h3 className="font-display text-lg font-semibold leading-snug text-charcoal sm:text-xl">
                        {story.title}
                      </h3>
                      <p className="line-clamp-2 text-sm leading-relaxed text-charcoal-muted">
                        {story.excerpt}
                      </p>
                    </div>
                    <Link
                      to={story.ctaTo}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:text-terracotta-dark transition-colors sm:text-sm"
                    >
                      <span>{story.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </Card>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {editorialNotes.map((story) => (
                <Card
                  key={story.id}
                  interactive
                  className="flex flex-col justify-between gap-3 p-5"
                >
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-terracotta-dark">{story.kicker}</p>
                    <h3 className="font-display text-lg font-semibold leading-snug text-charcoal">
                      {story.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-charcoal-muted">{story.excerpt}</p>
                  </div>
                  <Link
                    to={story.ctaTo}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:text-terracotta-dark transition-colors sm:text-sm"
                  >
                    <span>{story.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Card>
              ))}
            </div>
          </div>
        </PageContainer>
      </Section>

      {/* F. Compact Split FAQ Accordion (collapsed by default) */}
      <Section id="faq" surface="white">
        <PageContainer>
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="space-y-3 lg:col-span-4">
              <p className="text-xs font-semibold tracking-wide text-terracotta-dark">
                Common Questions
              </p>
              <h2 className="font-display text-2xl font-semibold leading-tight text-charcoal sm:text-3xl">
                Frequently asked questions
              </h2>
              <p className="text-sm leading-relaxed text-charcoal-muted">
                Quick answers on exploring Odisha, estimating INR budgets, and saving trips.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-sm">
                <Link
                  to="/contact"
                  className="font-semibold text-forest underline underline-offset-4 hover:text-terracotta-dark"
                >
                  Contact us
                </Link>
                <Link
                  to="/destinations"
                  className="font-semibold text-forest underline underline-offset-4 hover:text-terracotta-dark"
                >
                  Explore destinations
                </Link>
              </div>
            </div>

            <div className="divide-y divide-border-subtle rounded-[var(--radius-lg)] border border-border-subtle bg-ivory/40 lg:col-span-8">
              {FAQ_ITEMS.map((item) => {
                const isOpen = openFaqId === item.id;
                const panelId = `faq-panel-${item.id}`;
                const buttonId = `faq-button-${item.id}`;

                return (
                  <div key={item.id}>
                    <h3>
                      <button
                        id={buttonId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                        className="flex min-h-12 w-full items-center justify-between gap-4 px-5 py-3.5 text-left font-sans text-sm font-semibold text-charcoal transition-colors hover:bg-ivory cursor-pointer sm:text-base"
                      >
                        <span>{item.question}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-forest transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      hidden={!isOpen}
                      className="px-5 pb-4 pt-0.5 text-sm leading-relaxed text-charcoal-muted"
                    >
                      <p>{item.answer}</p>
                      {item.statusLabel && (
                        <p className="mt-2 text-xs font-medium text-terracotta-dark">
                          Planned milestone · {item.statusLabel}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </PageContainer>
      </Section>
    </>
  );
}
