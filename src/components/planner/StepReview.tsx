import {
  BookmarkCheck,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  LogIn,
  Pencil,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import { GeneratedItineraryPanel } from '@/src/components/planner/GeneratedItineraryPanel';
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
import type { PersistenceMode } from '@/src/types/auth';
import type { GeneratedItineraryResult } from '@/src/types/generatedItinerary';
import type { SavedItinerary } from '@/src/types/itinerary';
import type { TripPlanFormData, TripPlannerStepId } from '@/src/types/tripPlanner';

export interface GenerationErrorState {
  message: string;
  code: string;
}

export interface StepReviewProps {
  data: TripPlanFormData;
  tripTitle: string;
  onTripTitleChange: (value: string) => void;
  isAuthenticated: boolean;
  editingItineraryId: string | null;
  isSavingTrip: boolean;
  savedTrip: SavedItinerary | null;
  savedPersistenceMode: PersistenceMode | null;
  saveTripError: string | null;
  onSaveTrip: () => void;
  isSubmitting: boolean;
  isDuplicateSubmitted: boolean;
  generatedResult: GeneratedItineraryResult | null;
  generationError: GenerationErrorState | null;
  onEditStep: (step: TripPlannerStepId) => void;
  onSubmit: () => void;
  onGenerateSampleFallback: () => void;
  onResetForm: () => void;
}

const FALLBACK_ELIGIBLE_ERROR_CODES = new Set([
  'AI_UNAVAILABLE',
  'AI_TIMEOUT',
  'AI_QUOTA_EXCEEDED',
  'MALFORMED_AI_OUTPUT',
  'AI_PROVIDER_ERROR',
  'AI_AUTH_ERROR',
  'AI_INVALID_API_KEY',
  'AI_KEY_RESTRICTED',
  'AI_KEY_REVOKED',
  'AI_API_NOT_ENABLED',
  'AI_PERMISSION_DENIED',
  'AI_MODEL_NOT_FOUND',
  'AI_INVALID_REQUEST',
  'SERVICE_UNAVAILABLE',
]);

export function StepReview({
  data,
  tripTitle,
  onTripTitleChange,
  isAuthenticated,
  editingItineraryId,
  isSavingTrip,
  savedTrip,
  savedPersistenceMode,
  saveTripError,
  onSaveTrip,
  isSubmitting,
  isDuplicateSubmitted,
  generatedResult,
  generationError,
  onEditStep,
  onSubmit,
  onGenerateSampleFallback,
  onResetForm,
}: StepReviewProps) {
  const selectedDestinationNames = data.selectedDestinationSlugs
    .map((slug) => getDestinationBySlugSync(slug)?.name)
    .filter((name): name is string => Boolean(name));

  const computedDays = computeTripDays(data);
  const interestLabels = data.interests.map((slug) => getOptionLabel(INTEREST_OPTIONS, slug));
  const isBusy = isSubmitting || isSavingTrip;
  const canOfferSampleFallback =
    Boolean(generationError) && FALLBACK_ELIGIBLE_ERROR_CODES.has(generationError?.code ?? '');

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
              disabled={isBusy}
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
              02. Budget &amp; stay
            </h3>
            <Button
              variant="text"
              size="sm"
              disabled={isBusy}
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
              disabled={isBusy}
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
              04. Interests &amp; style
            </h3>
            <Button
              variant="text"
              size="sm"
              disabled={isBusy}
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
              <dt className="text-xs font-semibold text-charcoal-muted">Group &amp; pace</dt>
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

      {/* Generate Action Bar */}
      <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-border-subtle bg-ivory/45 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-charcoal">
            AI Itinerary &amp; Deterministic INR Budget
          </p>
          <p className="text-xs leading-relaxed text-charcoal-muted">
            Generates a geographically grouped Odisha schedule via server-side Gemini AI alongside
            an independent deterministic INR budget calculation (planning estimates only).
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          disabled={isBusy || isDuplicateSubmitted}
          onClick={onSubmit}
          className="sm:shrink-0"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Generating Itinerary...
            </>
          ) : isDuplicateSubmitted ? (
            <>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Itinerary Generated
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {generatedResult?.generationSource === 'sample-data-fallback'
                ? 'Retry AI Generation'
                : 'Generate My Itinerary'}
            </>
          )}
        </Button>
      </div>

      {/* Generation Loading Indicator */}
      {isSubmitting && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 rounded-[var(--radius-md)] border border-forest/25 bg-ivory px-4 py-3.5 text-sm text-forest"
        >
          <Loader2 className="h-4.5 w-4.5 animate-spin shrink-0" aria-hidden="true" />
          <span>
            Generating your Odisha itinerary with Gemini AI &amp; deterministic budget engine...
          </span>
        </div>
      )}

      {/* Honest AI Generation Error + Optional Explicit Sample-Data Fallback */}
      {generationError && !isSubmitting && (
        <Alert tone="error" title="Could not generate your AI itinerary">
          <div className="space-y-3">
            <p>{generationError.message}</p>
            {canOfferSampleFallback && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isBusy}
                  onClick={onGenerateSampleFallback}
                >
                  <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                  Preview Sample-Data Fallback (No AI)
                </Button>
                <span className="text-xs text-charcoal-muted">
                  Uses curated Odisha destinations + deterministic INR math; clearly labelled as
                  non-AI.
                </span>
              </div>
            )}
          </div>
        </Alert>
      )}

      {/* Generated Itinerary & Deterministic Budget Output */}
      {generatedResult && !isSubmitting && (
        <div className="space-y-4">
          <GeneratedItineraryPanel result={generatedResult} />
          <div className="flex flex-wrap items-center gap-3">
            <LinkButton to="/destinations" variant="secondary" size="sm">
              Explore more destinations
            </LinkButton>
            <Button variant="text" size="sm" onClick={onResetForm} disabled={isBusy}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Start a new plan
            </Button>
          </div>
        </div>
      )}

      {/* Save to Account Panel (Authenticated Persistence Workflow) */}
      <section
        aria-labelledby="save-trip-heading"
        className="space-y-4 rounded-[var(--radius-lg)] border border-forest/25 bg-ivory/65 p-5"
      >
        <div className="space-y-1">
          <h3 id="save-trip-heading" className="font-display text-lg font-semibold text-charcoal">
            {editingItineraryId ? 'Update saved trip' : 'Save this itinerary to My Trips'}
          </h3>
          <p className="text-sm text-charcoal-muted">
            {isAuthenticated
              ? generatedResult
                ? `Save both your trip preferences and the generated ${generatedResult.saveableDays.length}-day schedule to your private My Trips library.`
                : 'Give your itinerary a clear title so you can reopen, edit, duplicate, or print it anytime from My Trips.'
              : 'Sign in or create an account to save this itinerary privately. Your draft answers stay preserved in this browser while you sign in.'}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-12 sm:items-end">
          <div className="space-y-1.5 sm:col-span-8">
            <label
              htmlFor="planner-trip-title"
              className="block text-sm font-semibold text-charcoal"
            >
              Trip title
            </label>
            <input
              id="planner-trip-title"
              type="text"
              maxLength={140}
              value={tripTitle}
              disabled={isSavingTrip}
              onChange={(event) => onTripTitleChange(event.target.value)}
              placeholder="e.g., Golden Triangle & Chilika Family Trip"
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3.5 text-sm text-charcoal placeholder:text-charcoal-muted/60 focus:border-forest focus:outline-none"
            />
          </div>

          <div className="sm:col-span-4">
            {isAuthenticated ? (
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={isBusy}
                onClick={onSaveTrip}
                className="w-full"
              >
                {isSavingTrip ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" aria-hidden="true" />
                    {editingItineraryId ? 'Save Changes' : 'Save to My Trips'}
                  </>
                )}
              </Button>
            ) : (
              <LinkButton
                to="/login"
                state={{
                  from: '/plan-trip',
                  notice: 'Sign in to save your drafted Odisha trip plan to My Trips.',
                }}
                variant="secondary"
                size="md"
                className="w-full"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Sign In to Save
              </LinkButton>
            )}
          </div>
        </div>

        {!isAuthenticated && (
          <p className="text-xs text-charcoal-muted">
            Need an account?{' '}
            <LinkButton
              to="/register"
              state={{ from: '/plan-trip' }}
              variant="text"
              size="sm"
              className="min-h-0 px-0 py-0 text-xs"
            >
              Create a free traveler account
            </LinkButton>
          </p>
        )}

        {saveTripError && (
          <Alert tone="error" title="Could not save trip">
            {saveTripError}
          </Alert>
        )}

        {savedTrip && !isSavingTrip && (
          <div
            role="status"
            aria-live="polite"
            className="space-y-3 rounded-[var(--radius-md)] border border-status-success/35 bg-surface p-4"
          >
            <div className="flex items-start gap-2.5">
              <BookmarkCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-status-success"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-charcoal">
                  {editingItineraryId
                    ? `Updated "${savedTrip.title}"`
                    : `Saved "${savedTrip.title}" to My Trips`}
                </p>
                <p className="text-xs text-charcoal-muted">
                  {savedTrip.days.length > 0
                    ? `Includes ${savedTrip.days.length}-day itinerary schedule. `
                    : ''}
                  {savedPersistenceMode === 'ephemeral-dev-fallback'
                    ? 'Saved in temporary development storage while MongoDB is unreachable.'
                    : 'Stored persistently in your account database.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <LinkButton to="/my-trips" variant="secondary" size="sm">
                Open My Trips
              </LinkButton>
              <Button variant="text" size="sm" onClick={onResetForm}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Start a new plan
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

