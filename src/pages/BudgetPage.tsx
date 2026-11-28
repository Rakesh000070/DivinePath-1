import { type FormEvent, useEffect, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Loader2,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { Button, LinkButton } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Alert, Badge } from '@/src/components/ui/Feedback';
import { FormField, Input, Select } from '@/src/components/ui/FormControls';
import { PageContainer, PageHeader } from '@/src/components/ui/Typography';
import { DESTINATIONS } from '@/src/data/odishaData';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import {
  ACCOMMODATION_OPTIONS,
  BUDGET_SCOPE_OPTIONS,
  PACE_OPTIONS,
  TRANSPORT_MODE_OPTIONS,
} from '@/src/lib/tripPlannerValidation';
import {
  estimateTripBudget,
  type BudgetEstimateResponse,
} from '@/src/services/itineraryService';
import { ApiClientError } from '@/src/types/auth';
import type {
  AccommodationTier,
  BudgetScope,
  TransportMode,
  TravelPace,
} from '@/src/types/tripPlanner';

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function BudgetPage() {
  useDocumentTitle('Budget Calculator');

  const [startingCity, setStartingCity] = useState('Bhubaneswar');
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(['puri', 'konark']);
  const [durationDays, setDurationDays] = useState(4);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [budgetAmountInr, setBudgetAmountInr] = useState(32000);
  const [budgetScope, setBudgetScope] = useState<BudgetScope>('group');
  const [includesTravelToOdisha, setIncludesTravelToOdisha] = useState(false);
  const [accommodationTier, setAccommodationTier] = useState<AccommodationTier>('standard');
  const [transportMode, setTransportMode] = useState<TransportMode>('train');
  const [travelPace, setTravelPace] = useState<TravelPace>('balanced');

  const [result, setResult] = useState<BudgetEstimateResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runEstimate(signal?: AbortSignal) {
    if (selectedSlugs.length === 0) {
      setError('Select at least one Odisha destination to estimate costs.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await estimateTripBudget(
        {
          startingCity: startingCity.trim() || 'Bhubaneswar',
          destinationSlugs: selectedSlugs,
          timingMode: 'duration',
          durationDays: Math.min(21, Math.max(1, Math.round(durationDays))),
          travelers: {
            adults: Math.min(20, Math.max(1, Math.round(adults))),
            children: Math.min(15, Math.max(0, Math.round(children))),
          },
          budget: {
            amountInr: Math.min(5000000, Math.max(1000, Math.round(budgetAmountInr))),
            scope: budgetScope,
            includesTravelToOdisha,
            flexibility: 'moderate',
            accommodationTier,
            priorityBalance: 'balanced',
          },
          transportation: {
            mode: transportMode,
            costBasis: 'estimated',
          },
          style: {
            interests: ['temples-pilgrimage', 'beaches'],
            travelCompanion: adults + children === 1 ? 'solo' : adults === 2 && children === 0 ? 'couple' : 'family',
            travelPace,
          },
        },
        signal,
      );
      setResult(data);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to calculate budget estimate right now.',
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void runEstimate(controller.signal);
    return () => controller.abort();
    // Run initial calculation once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggleDestination(slug: string) {
    setSelectedSlugs((prev) =>
      prev.includes(slug)
        ? prev.length > 1
          ? prev.filter((item) => item !== slug)
          : prev
        : prev.length < 6
          ? [...prev, slug]
          : prev,
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runEstimate();
  }

  const budget = result?.budget ?? null;
  const hasShortfall = Boolean(budget && budget.shortfallInr > 0);

  return (
    <div>
      <PageHeader
        eyebrow="Deterministic INR Estimator"
        title="Odisha trip budget calculator"
        description="Calculate transparent, category-by-category INR planning estimates distinguishing per-person, per-room, per-night, and group expenses."
        actions={
          <>
            <LinkButton to="/plan-trip" variant="primary" size="md">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Open Full Trip Planner
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
            <LinkButton to="/destinations" variant="secondary" size="md">
              Explore Destinations
            </LinkButton>
          </>
        }
      />

      <PageContainer className="py-8 sm:py-10 space-y-6">
        <Alert tone="info" title="Planning estimates only — not live booking rates">
          All INR figures are deterministic planning estimates calculated by server rules across 7
          expense categories. Hotel tariffs, train/bus fares, and monument entry fees vary by
          season and must be verified before booking.
        </Alert>

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Interactive Controls */}
          <Card className="lg:col-span-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-charcoal">
                <Calculator className="h-5 w-5 text-forest" aria-hidden="true" />
                Trip parameters
              </h2>

              <FormField id="budget-city" label="Starting city" required>
                <Input
                  id="budget-city"
                  value={startingCity}
                  onChange={(e) => setStartingCity(e.target.value)}
                  placeholder="Bhubaneswar, Kolkata, Delhi..."
                />
              </FormField>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-charcoal">
                  Odisha destinations ({selectedSlugs.length} selected)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DESTINATIONS.map((dest) => {
                    const active = selectedSlugs.includes(dest.slug);
                    return (
                      <button
                        key={dest.slug}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleDestination(dest.slug)}
                        className={`rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-forest bg-forest text-ivory'
                            : 'border-border-subtle bg-ivory text-charcoal hover:border-forest/50'
                        }`}
                      >
                        {dest.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <FormField id="budget-days" label="Days (1–21)" required>
                  <Input
                    id="budget-days"
                    type="number"
                    min={1}
                    max={21}
                    value={durationDays}
                    onChange={(e) => setDurationDays(Number(e.target.value) || 1)}
                  />
                </FormField>

                <FormField id="budget-adults" label="Adults" required>
                  <Input
                    id="budget-adults"
                    type="number"
                    min={1}
                    max={20}
                    value={adults}
                    onChange={(e) => setAdults(Number(e.target.value) || 1)}
                  />
                </FormField>

                <FormField id="budget-children" label="Children">
                  <Input
                    id="budget-children"
                    type="number"
                    min={0}
                    max={15}
                    value={children}
                    onChange={(e) => setChildren(Math.max(0, Number(e.target.value) || 0))}
                  />
                </FormField>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <FormField id="budget-amount" label="Budget amount (INR)" required>
                  <Input
                    id="budget-amount"
                    type="number"
                    min={1000}
                    max={5000000}
                    step={500}
                    value={budgetAmountInr}
                    onChange={(e) => setBudgetAmountInr(Number(e.target.value) || 1000)}
                  />
                </FormField>

                <FormField id="budget-scope" label="Budget scope" required>
                  <Select
                    id="budget-scope"
                    value={budgetScope}
                    onChange={(e) => setBudgetScope(e.target.value as BudgetScope)}
                  >
                    {BUDGET_SCOPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-charcoal cursor-pointer">
                <input
                  type="checkbox"
                  checked={includesTravelToOdisha}
                  onChange={(e) => setIncludesTravelToOdisha(e.target.checked)}
                  className="h-4 w-4 accent-forest"
                />
                <span>Include round-trip travel to/from Odisha</span>
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <FormField id="budget-stay" label="Accommodation tier" required>
                  <Select
                    id="budget-stay"
                    value={accommodationTier}
                    onChange={(e) => setAccommodationTier(e.target.value as AccommodationTier)}
                  >
                    {ACCOMMODATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </Select>
                </FormField>

                <FormField id="budget-transport" label="Transport mode" required>
                  <Select
                    id="budget-transport"
                    value={transportMode}
                    onChange={(e) => setTransportMode(e.target.value as TransportMode)}
                  >
                    {TRANSPORT_MODE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>

              <FormField id="budget-pace" label="Travel pace" required>
                <Select
                  id="budget-pace"
                  value={travelPace}
                  onChange={(e) => setTravelPace(e.target.value as TravelPace)}
                >
                  {PACE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </FormField>

              <Button type="submit" variant="primary" size="md" disabled={loading} className="w-full">
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Calculating estimate...
                  </>
                ) : (
                  <>
                    <Wallet className="h-4 w-4" aria-hidden="true" />
                    Recalculate INR Budget
                  </>
                )}
              </Button>
            </form>
          </Card>

          {/* Deterministic Results Panel */}
          <div className="space-y-5 lg:col-span-7">
            {error && (
              <Alert tone="error" title="Could not calculate estimate">
                {error}
              </Alert>
            )}

            {budget && (
              <Card className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-4">
                  <div>
                    <p className="font-mono text-xs text-forest">Server-Calculated Breakdown</p>
                    <h2 className="font-display text-xl font-semibold text-charcoal sm:text-2xl">
                      Estimated Trip Cost ({budget.durationDays}d / {budget.nights}n)
                    </h2>
                  </div>
                  <Badge tone={hasShortfall ? 'terracotta' : 'forest'}>
                    {hasShortfall
                      ? 'Over Budget'
                      : budget.budgetStatus === 'tight-fit'
                        ? 'Tight Fit'
                        : 'Within Budget'}
                  </Badge>
                </div>

                {/* 4 KPI Summary Cards */}
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/55 p-3">
                    <p className="text-xs font-semibold text-charcoal-muted">Group budget</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-charcoal tabular-nums">
                      {formatInr(budget.effectiveGroupBudgetInr)}
                    </p>
                    <p className="text-[11px] text-charcoal-muted">
                      {budget.userBudgetScope === 'per-person'
                        ? `${formatInr(budget.userBudgetInputInr)} × ${budget.travelers.total}`
                        : 'Configured group total'}
                    </p>
                  </div>

                  <div className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/55 p-3">
                    <p className="text-xs font-semibold text-charcoal-muted">Estimated total</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-forest tabular-nums">
                      {formatInr(budget.estimatedTotalInr)}
                    </p>
                    <p className="text-[11px] text-charcoal-muted">
                      {budget.travelers.estimatedRooms} room
                      {budget.travelers.estimatedRooms === 1 ? '' : 's'} · {budget.nights} night
                      {budget.nights === 1 ? '' : 's'}
                    </p>
                  </div>

                  <div className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/55 p-3">
                    <p className="text-xs font-semibold text-charcoal-muted">Per person</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-charcoal tabular-nums">
                      {formatInr(budget.estimatedPerPersonInr)}
                    </p>
                    <p className="text-[11px] text-charcoal-muted">
                      Across {budget.travelers.total} traveler
                      {budget.travelers.total === 1 ? '' : 's'}
                    </p>
                  </div>

                  <div
                    className={`rounded-[var(--radius-md)] border p-3 ${
                      hasShortfall
                        ? 'border-terracotta/50 bg-terracotta/8'
                        : 'border-status-success/35 bg-ivory/55'
                    }`}
                  >
                    <p className="text-xs font-semibold text-charcoal-muted">
                      {hasShortfall ? 'Shortfall' : 'Remaining buffer'}
                    </p>
                    <p
                      className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
                        hasShortfall ? 'text-terracotta-dark' : 'text-status-success'
                      }`}
                    >
                      {hasShortfall
                        ? `-${formatInr(budget.shortfallInr)}`
                        : `+${formatInr(budget.remainingBudgetInr)}`}
                    </p>
                    <p className="text-[11px] text-charcoal-muted">
                      {hasShortfall ? 'See savings ideas below' : 'Estimated headroom'}
                    </p>
                  </div>
                </div>

                {/* 7-Category Table */}
                <div className="overflow-x-auto rounded-[var(--radius-md)] border border-border-subtle">
                  <table className="w-full min-w-[500px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border-subtle bg-ivory-muted/70 text-xs font-semibold text-charcoal-muted">
                        <th className="px-3.5 py-2.5">Category</th>
                        <th className="px-3.5 py-2.5">Basis</th>
                        <th className="px-3.5 py-2.5">Formula</th>
                        <th className="px-3.5 py-2.5 text-right">Est. INR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle bg-surface">
                      {budget.categories.map((item) => (
                        <tr key={item.category} className="align-top">
                          <td className="px-3.5 py-2.5">
                            <p className="font-semibold text-charcoal">{item.label}</p>
                            <p className="text-xs text-charcoal-muted">{item.notes}</p>
                          </td>
                          <td className="px-3.5 py-2.5 whitespace-nowrap text-xs font-medium text-forest">
                            {item.basisLabel}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono text-xs text-charcoal-muted">
                            {item.formula}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-charcoal tabular-nums whitespace-nowrap">
                            {formatInr(item.subtotalInr)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {budget.lowerCostAlternatives.length > 0 && (
                  <div className="space-y-2.5 rounded-[var(--radius-md)] border border-border-subtle bg-ivory/45 p-4">
                    <h3 className="font-display text-base font-semibold text-charcoal">
                      Lower-cost alternatives (without changing your inputs)
                    </h3>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {budget.lowerCostAlternatives.map((alt) => (
                        <div
                          key={alt.id}
                          className="rounded-[var(--radius-sm)] border border-border-subtle bg-surface p-3 space-y-1"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-charcoal">{alt.title}</p>
                            <span className="font-mono text-xs font-semibold text-status-success whitespace-nowrap">
                              Save ~{formatInr(alt.estimatedSavingsInr)}
                            </span>
                          </div>
                          <p className="text-xs text-charcoal-muted">{alt.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <details className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/35 p-3 text-xs text-charcoal-muted">
                  <summary className="cursor-pointer font-semibold text-forest">
                    Estimate assumptions ({budget.assumptions.length})
                  </summary>
                  <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed">
                    {budget.assumptions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </details>
              </Card>
            )}
          </div>
        </div>
      </PageContainer>
    </div>
  );
}
