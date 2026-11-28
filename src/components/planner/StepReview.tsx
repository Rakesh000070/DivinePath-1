import { CheckCircle2, Loader2, Pencil, RotateCcw, Send } from 'lucide-react';
import { Button, LinkButton } from '@/src/components/ui/Button';
import { Alert } from '@/src/components/ui/Feedback';
import {
  ACCOMMODATION_OPTIONS,
  BUDGET_FLEXIBILITY_OPTIONS,
  BUDGET_SCOPE_OPTIONS,
  COMPANION_OPTIONS,
  INTEREST_OPTIONS,
  PACE_OPTIONS,
  PRIORITY_BALANCE_OPTIONS,
  TRANSPORT_COST_BASIS_OPTIONS,
  TRANSPORT_MODE_OPTIONS,
  computeTripDays,
  formatInrAmount,
  getOptionLabel,
} from '@/src/lib/tripPlannerValidation';
import { getDestinationBySlugSync } from '@/src/services/destinationService';
import type {
  TripPlanFormData,
  TripPlanSubmissionResult,
  TripPlannerStepId,
} from '@/src/types/tripPlanner';

export interface StepReviewProps {
  data: TripPlanFormData;
  isSubmitting: boolean;
  isDuplicateSubmitted: boolean;
  submissionResult: TripPlanSubmissionResult | null;
  submissionError: string | null;
  onEditStep: (step: TripPlannerStepId) => void;
  onSubmit: () => void;
  onResetForm: () => void;
}

export function StepReview({
  data,
  isSubmitting,
  isDuplicateSubmitted,
  submissionResult,
  submissionError,
  onEditStep,
  onSubmit,
  onResetForm,
}: StepReviewProps) {
  const selectedDestinationNames = data.selectedDestinationSlugs
    .map((slug) => getDestinationBySlugSync(slug)?.name)
    .filter((name): name is string => Boolean(name));

  const computedDays = computeTripDays(data);
  const interestLabels = data.interests.map((slug) => getOptionLabel(INTEREST_OPTIONS, slug));

  return (
    <div className="space-y-6">
      <div className="grid gap-5 md:grid-cols-2">
        {/* Section 1: Basic Information */}
        <section
          aria-labelledby="review-step-1"
          className="space-y-3 rounded-[var(--radius-md)] border border-border-subtle bg-ivory/45 p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
            <h3 id="review-step-1" className="font-display text-lg font-semibold text-charcoal">
              01. Basic information
            </h3>
            <Button
              variant="text"
              size="sm"
              disabled={isSubmitting}
              onClick={() => onEditStep(1)}
              className="min-h-9 text-xs"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </Button>
          </div>

          <dl className="space-y-2.5 text-sm">
            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">Starting city</dt>
              <dd className="text-charcoal">{data.startingCity.trim() || 'Not specified'}</dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">Destination preferences</dt>
              <dd className="text-charcoal">
                {selectedDestinationNames.length > 0
                  ? selectedDestinationNames.join(' · ')
                  : 'No preset stops selected'}
                {data.customDestinationNotes.trim() && (
                  <span className="mt-1 block text-xs text-charcoal-muted">
                    Notes: {data.customDestinationNotes.trim()}
                  </span>
                )}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">Timing</dt>
              <dd className="font-mono text-xs text-charcoal tabular-nums sm:text-sm">
                {data.timingMode === 'dates'
                  ? `${data.startDate} to ${data.endDate}${computedDays ? ` (${computedDays} day${computedDays === 1 ? '' : 's'})` : ''}`
                  : `${data.durationDays} day${data.durationDays === 1 ? '' : 's'} (flexible dates)`}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">Travelers</dt>
              <dd className="font-mono text-xs text-charcoal tabular-nums sm:text-sm">
                {data.adults} adult{data.adults === 1 ? '' : 's'}
                {data.children > 0
                  ? ` · ${data.children} child${data.children === 1 ? '' : 'ren'}`
                  : ' · 0 children'}{' '}
                ({data.adults + data.children} total)
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">Budget scope</dt>
              <dd className="text-charcoal">
                {getOptionLabel(BUDGET_SCOPE_OPTIONS, data.budgetScope)} ·{' '}
                {data.includesTravelToOdisha
                  ? 'Includes travel to & from Odisha'
                  : 'Expenses within Odisha only'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Section 2: Budget & Accommodation */}
        <section
          aria-labelledby="review-step-2"
          className="space-y-3 rounded-[var(--radius-md)] border border-border-subtle bg-ivory/45 p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
            <h3 id="review-step-2" className="font-display text-lg font-semibold text-charcoal">
              02. Budget & stay
            </h3>
            <Button
              variant="text"
              size="sm"
              disabled={isSubmitting}
              onClick={() => onEditStep(2)}
              className="min-h-9 text-xs"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </Button>
          </div>

          <dl className="space-y-2.5 text-sm">
            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">
                {data.budgetScope === 'per-person' ? 'Per-person budget (INR)' : 'Total budget (INR)'}
              </dt>
              <dd className="font-mono text-base font-semibold text-forest tabular-nums">
                {formatInrAmount(data.totalBudgetInr)}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">Budget flexibility</dt>
              <dd className="text-charcoal">
                {getOptionLabel(BUDGET_FLEXIBILITY_OPTIONS, data.budgetFlexibility)}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">Accommodation tier</dt>
              <dd className="text-charcoal">
                {getOptionLabel(ACCOMMODATION_OPTIONS, data.accommodationTier)}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">Planning priority</dt>
              <dd className="text-charcoal">
                {getOptionLabel(PRIORITY_BALANCE_OPTIONS, data.priorityBalance)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Section 3: Transportation */}
        <section
          aria-labelledby="review-step-3"
          className="space-y-3 rounded-[var(--radius-md)] border border-border-subtle bg-ivory/45 p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
            <h3 id="review-step-3" className="font-display text-lg font-semibold text-charcoal">
              03. Transportation
            </h3>
            <Button
              variant="text"
              size="sm"
              disabled={isSubmitting}
              onClick={() => onEditStep(3)}
              className="min-h-9 text-xs"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </Button>
          </div>

          <dl className="space-y-2.5 text-sm">
            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">Preferred transport</dt>
              <dd className="text-charcoal">
                {getOptionLabel(TRANSPORT_MODE_OPTIONS, data.transportMode)}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">Transport cost basis</dt>
              <dd className="text-charcoal">
                {getOptionLabel(TRANSPORT_COST_BASIS_OPTIONS, data.transportCostBasis)}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">Additional notes</dt>
              <dd className="text-charcoal-muted">
                {data.transportNotes.trim() || 'None provided'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Section 4: Interests & Travel Style */}
        <section
          aria-labelledby="review-step-4"
          className="space-y-3 rounded-[var(--radius-md)] border border-border-subtle bg-ivory/45 p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
            <h3 id="review-step-4" className="font-display text-lg font-semibold text-charcoal">
              04. Interests & style
            </h3>
            <Button
              variant="text"
              size="sm"
              disabled={isSubmitting}
              onClick={() => onEditStep(4)}
              className="min-h-9 text-xs"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </Button>
          </div>

          <dl className="space-y-2.5 text-sm">
            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">Selected interests</dt>
              <dd className="text-charcoal">
                {interestLabels.length > 0 ? interestLabels.join(' · ') : 'None selected'}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">Group & pace</dt>
              <dd className="text-charcoal">
                {getOptionLabel(COMPANION_OPTIONS, data.travelCompanion)} ·{' '}
                {getOptionLabel(PACE_OPTIONS, data.travelPace)} pace
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">Dietary requirements</dt>
              <dd className="text-charcoal-muted">
                {data.dietaryRequirements.trim() || 'None specified'}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-charcoal-muted">
                Accessibility requirements
              </dt>
              <dd className="text-charcoal-muted">
                {data.accessibilityRequirements.trim() || 'None specified'}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Submission Error */}
      {submissionError && (
        <Alert tone="error" title="Could not prepare your itinerary request">
          {submissionError}
        </Alert>
      )}

      {/* Submission Loading Indicator */}
      {isSubmitting && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 rounded-[var(--radius-md)] border border-forest/25 bg-ivory px-4 py-3.5 text-sm text-forest"
        >
          <Loader2 className="h-4.5 w-4.5 animate-spin shrink-0" aria-hidden="true" />
          <span>Validating and packaging your Odisha trip preferences...</span>
        </div>
      )}

      {/* Post-submission Confirmation (Honest Phase 4 handoff—no fabricated itinerary/prices) */}
      {submissionResult && !isSubmitting && (
        <div
          role="status"
          aria-live="polite"
          className="space-y-4 rounded-[var(--radius-lg)] border border-forest/30 bg-ivory p-5"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-status-success"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h3 className="font-display text-lg font-semibold text-charcoal">
                Trip plan request ready for itinerary generation
              </h3>
              <p className="font-mono text-xs text-forest tabular-nums">
                Reference: {submissionResult.requestId} ·{' '}
                {submissionResult.backendIntegrated
                  ? 'Submitted to configured backend'
                  : 'Prepared locally (Phase 4 data flow)'}
              </p>
              <p className="text-sm leading-relaxed text-charcoal-muted">
                {submissionResult.message}
              </p>
            </div>
          </div>

          <details className="rounded-[var(--radius-md)] border border-border-subtle bg-surface p-3 text-xs text-charcoal-muted">
            <summary className="cursor-pointer font-semibold text-forest">
              Inspect structured request payload (JSON)
            </summary>
            <pre className="mt-3 max-h-64 overflow-auto font-mono text-[11px] leading-relaxed text-charcoal">
              {JSON.stringify(submissionResult.payload, null, 2)}
            </pre>
          </details>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <LinkButton to="/destinations" variant="secondary" size="sm">
              Explore more destinations
            </LinkButton>
            <Button variant="text" size="sm" onClick={onResetForm}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Start a new plan
            </Button>
          </div>
        </div>
      )}

      {/* Primary Generate Action Bar */}
      <div className="flex flex-col gap-3 border-t border-border-subtle pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-charcoal-muted">
          Phase 4 prepares and validates your structured trip request. No AI itinerary or live
          travel prices are fabricated here.
        </p>

        <Button
          type="button"
          variant="primary"
          size="lg"
          disabled={isSubmitting || isDuplicateSubmitted}
          onClick={onSubmit}
          className="sm:shrink-0"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Preparing Request...
            </>
          ) : isDuplicateSubmitted ? (
            <>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Request Already Prepared
            </>
          ) : (
            <>
              <Send className="h-4 w-4" aria-hidden="true" />
              Generate My Itinerary
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
