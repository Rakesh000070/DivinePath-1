import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { PlannerStepper } from '@/src/components/planner/PlannerStepper';
import { StepBasicInfo } from '@/src/components/planner/StepBasicInfo';
import { StepBudgetAccommodation } from '@/src/components/planner/StepBudgetAccommodation';
import { StepInterestsStyle } from '@/src/components/planner/StepInterestsStyle';
import { StepReview } from '@/src/components/planner/StepReview';
import { StepTransportation } from '@/src/components/planner/StepTransportation';
import { Button, LinkButton } from '@/src/components/ui/Button';
import { Alert } from '@/src/components/ui/Feedback';
import { PageContainer, PageHeader } from '@/src/components/ui/Typography';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { useTripDraft } from '@/src/lib/tripDraft';
import {
  clearStoredTripPlannerState,
  loadStoredTripPlannerState,
  saveStoredTripPlannerState,
} from '@/src/lib/tripPlannerStorage';
import {
  ACCOMMODATION_OPTIONS,
  COMPANION_OPTIONS,
  DEFAULT_TRIP_PLAN_FORM,
  PACE_OPTIONS,
  TRANSPORT_MODE_OPTIONS,
  TRIP_PLANNER_STEPS,
  computeTripDays,
  formatInrAmount,
  getOptionLabel,
  validateAllSteps,
  validateStep,
} from '@/src/lib/tripPlannerValidation';
import { getDestinationBySlugSync } from '@/src/services/destinationService';
import {
  TripPlannerServiceError,
  computeTripPlanFingerprint,
  submitTripPlanRequest,
} from '@/src/services/tripPlannerService';
import type {
  TripInterestSlug,
  TripPlanFormData,
  TripPlanSubmissionResult,
  TripPlanValidationErrors,
  TripPlannerStepId,
} from '@/src/types/tripPlanner';

export function PlanTripPage() {
  useDocumentTitle('Smart Trip Planner');
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    slugs: draftSlugs,
    addDestination: addToDraft,
    removeDestination: removeFromDraft,
    clearAll: clearDraft,
  } = useTripDraft();

  const initialStored = useMemo(() => loadStoredTripPlannerState(draftSlugs), []);
  const [formData, setFormData] = useState<TripPlanFormData>(initialStored.formData);
  const [currentStep, setCurrentStep] = useState<TripPlannerStepId>(initialStored.currentStep);
  const [highestVisitedStep, setHighestVisitedStep] = useState<TripPlannerStepId>(
    initialStored.highestVisitedStep,
  );
  const [errors, setErrors] = useState<TripPlanValidationErrors>({});
  const [addedNotice, setAddedNotice] = useState<string | null>(null);
  const [invalidAddNotice, setInvalidAddNotice] = useState<string | null>(null);

  // Submission state + duplicate-submission protection
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<TripPlanSubmissionResult | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [lastSubmittedFingerprint, setLastSubmittedFingerprint] = useState<string | null>(null);
  const inFlightRef = useRef(false);
  const submitAbortRef = useRef<AbortController | null>(null);
  const stepHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const hasMountedRef = useRef(false);

  // Handle `?add=<slug>` handoff from Phase 3 Explore Destinations / Detail pages
  useEffect(() => {
    const rawAdd = searchParams.get('add');
    if (!rawAdd) return;

    const matched = getDestinationBySlugSync(rawAdd);
    if (matched) {
      addToDraft(matched.slug);
      setFormData((prev) =>
        prev.selectedDestinationSlugs.includes(matched.slug)
          ? prev
          : {
              ...prev,
              selectedDestinationSlugs: [...prev.selectedDestinationSlugs, matched.slug],
            },
      );
      setAddedNotice(`${matched.name} was added to your Odisha destination preferences.`);
      setInvalidAddNotice(null);
    } else {
      setInvalidAddNotice(
        `We could not find an Odisha destination matching "${rawAdd}" to add to your trip.`,
      );
      setAddedNotice(null);
    }

    const next = new URLSearchParams(searchParams);
    next.delete('add');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, addToDraft]);

  // Persist form values and active step automatically on every change
  useEffect(() => {
    saveStoredTripPlannerState({
      formData,
      currentStep,
      highestVisitedStep,
    });
  }, [formData, currentStep, highestVisitedStep]);

  // Move keyboard focus cleanly to the active step heading after step changes
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    stepHeadingRef.current?.focus();
  }, [currentStep]);

  // Abort any in-flight submission on unmount
  useEffect(() => {
    return () => {
      submitAbortRef.current?.abort();
    };
  }, []);

  const currentFingerprint = useMemo(() => computeTripPlanFingerprint(formData), [formData]);
  const isDuplicateSubmitted =
    Boolean(submissionResult) && lastSubmittedFingerprint === currentFingerprint;

  const completedSteps = useMemo<Record<TripPlannerStepId, boolean>>(() => {
    const validation = validateAllSteps(formData);
    return {
      1: Object.keys(validation.errorsByStep[1]).length === 0,
      2: Object.keys(validation.errorsByStep[2]).length === 0,
      3: Object.keys(validation.errorsByStep[3]).length === 0,
      4: Object.keys(validation.errorsByStep[4]).length === 0,
      5: validation.isValid,
    };
  }, [formData]);

  const handleFieldChange = useCallback(
    <K extends keyof TripPlanFormData>(field: K, value: TripPlanFormData[K]) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
      setSubmissionError(null);
      setErrors((prev) => {
        if (!prev[field] && !(field === 'customDestinationNotes' && prev.destinationPreferences)) {
          return prev;
        }
        const next = { ...prev };
        delete next[field];
        if (field === 'customDestinationNotes') {
          delete next.destinationPreferences;
        }
        if (field === 'timingMode') {
          delete next.startDate;
          delete next.endDate;
          delete next.durationDays;
        }
        return next;
      });
    },
    [],
  );

  const handleToggleDestination = useCallback(
    (slug: string) => {
      const exists = formData.selectedDestinationSlugs.includes(slug);
      setFormData((prev) => {
        const alreadySelected = prev.selectedDestinationSlugs.includes(slug);
        const nextSlugs = alreadySelected
          ? prev.selectedDestinationSlugs.filter((item) => item !== slug)
          : [...prev.selectedDestinationSlugs, slug];
        return { ...prev, selectedDestinationSlugs: nextSlugs };
      });
      if (exists) {
        removeFromDraft(slug);
      } else {
        addToDraft(slug);
      }
      setSubmissionError(null);
      setErrors((prev) => {
        if (!prev.destinationPreferences) return prev;
        const next = { ...prev };
        delete next.destinationPreferences;
        return next;
      });
    },
    [formData.selectedDestinationSlugs, addToDraft, removeFromDraft],
  );

  const handleToggleInterest = useCallback((interest: TripInterestSlug) => {
    setFormData((prev) => {
      const exists = prev.interests.includes(interest);
      const nextInterests = exists
        ? prev.interests.filter((item) => item !== interest)
        : [...prev.interests, interest];
      return { ...prev, interests: nextInterests };
    });
    setSubmissionError(null);
    setErrors((prev) => {
      if (!prev.interests) return prev;
      const next = { ...prev };
      delete next.interests;
      return next;
    });
  }, []);

  function goToStep(targetStep: TripPlannerStepId) {
    if (isSubmitting) return;

    // Moving backwards or jumping to a prior/already-visited step always preserves current inputs
    if (targetStep < currentStep) {
      setErrors({});
      setCurrentStep(targetStep);
      return;
    }

    // Moving forward requires validating every step up to targetStep - 1
    for (let step = currentStep; step < targetStep; step++) {
      const stepId = step as TripPlannerStepId;
      const stepErrors = validateStep(stepId, formData);
      if (Object.keys(stepErrors).length > 0) {
        setCurrentStep(stepId);
        setErrors(stepErrors);
        return;
      }
    }

    setErrors({});
    setCurrentStep(targetStep);
    setHighestVisitedStep((prev) => (targetStep > prev ? targetStep : prev));
  }

  function handleNext() {
    if (currentStep >= 5) return;
    const stepErrors = validateStep(currentStep, formData);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }

    const nextStep = (currentStep + 1) as TripPlannerStepId;
    setErrors({});
    setCurrentStep(nextStep);
    setHighestVisitedStep((prev) => (nextStep > prev ? nextStep : prev));
  }

  function handleBack() {
    if (currentStep <= 1 || isSubmitting) return;
    setErrors({});
    setCurrentStep((currentStep - 1) as TripPlannerStepId);
  }

  async function handleGenerateSubmit() {
    if (inFlightRef.current || isSubmitting || isDuplicateSubmitted) {
      return;
    }

    const fullValidation = validateAllSteps(formData);
    if (!fullValidation.isValid && fullValidation.firstInvalidStep) {
      setCurrentStep(fullValidation.firstInvalidStep);
      setErrors(fullValidation.errorsByStep[fullValidation.firstInvalidStep]);
      return;
    }

    inFlightRef.current = true;
    setIsSubmitting(true);
    setSubmissionError(null);

    const controller = new AbortController();
    submitAbortRef.current = controller;

    try {
      const result = await submitTripPlanRequest(formData, { signal: controller.signal });
      setSubmissionResult(result);
      setLastSubmittedFingerprint(currentFingerprint);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      const message =
        err instanceof TripPlannerServiceError
          ? err.message
          : 'Unable to prepare your itinerary request right now. Please try again.';
      setSubmissionError(message);
    } finally {
      inFlightRef.current = false;
      setIsSubmitting(false);
    }
  }

  function handleResetForm() {
    if (isSubmitting) return;
    clearStoredTripPlannerState();
    clearDraft();
    setFormData({ ...DEFAULT_TRIP_PLAN_FORM });
    setCurrentStep(1);
    setHighestVisitedStep(1);
    setErrors({});
    setSubmissionResult(null);
    setSubmissionError(null);
    setLastSubmittedFingerprint(null);
    setAddedNotice(null);
    setInvalidAddNotice(null);
  }

  const activeStepMeta = TRIP_PLANNER_STEPS[currentStep - 1];
  const errorMessages = Object.values(errors).filter((msg): msg is string => Boolean(msg));
  const computedDays = computeTripDays(formData);
  const selectedDestinationNames = formData.selectedDestinationSlugs
    .map((slug) => getDestinationBySlugSync(slug)?.name)
    .filter((name): name is string => Boolean(name));

  return (
    <div>
      <PageHeader
        eyebrow="Smart Trip Planner · 5-Step Setup"
        title="Plan your Odisha journey"
        description="Share your route preferences, INR budget framework, transport style, and travel interests—then review everything in one place before generating your itinerary."
        actions={
          <>
            <LinkButton to="/destinations" variant="secondary" size="md">
              Explore Destinations
            </LinkButton>
            <Button variant="text" size="md" onClick={handleResetForm} disabled={isSubmitting}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset form
            </Button>
          </>
        }
      />

      <PageContainer className="py-7 sm:py-10 space-y-6">
        {addedNotice && (
          <Alert tone="success" title="Destination added to your trip">
            {addedNotice}
          </Alert>
        )}

        {invalidAddNotice && (
          <Alert tone="error" title="Could not add requested destination">
            {invalidAddNotice}
          </Alert>
        )}

        {/* Step Progress & Direct Stepper Navigation */}
        <PlannerStepper
          currentStep={currentStep}
          highestVisitedStep={highestVisitedStep}
          completedSteps={completedSteps}
          onSelectStep={goToStep}
          disabled={isSubmitting}
        />

        {/* Workspace Grid: Main Form + Compact Live Summary on Steps 1–4 */}
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className={currentStep === 5 ? 'lg:col-span-12' : 'lg:col-span-8'}>
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                if (currentStep < 5) {
                  handleNext();
                } else {
                  void handleGenerateSubmit();
                }
              }}
              className="rounded-[var(--radius-lg)] border border-border-subtle bg-surface p-5 sm:p-7 space-y-6"
            >
              <header className="space-y-1 border-b border-border-subtle pb-4">
                <p className="font-mono text-xs font-medium text-terracotta-dark tabular-nums">
                  Step 0{activeStepMeta.id} of 05
                </p>
                <h2
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="font-display text-xl font-semibold text-charcoal outline-none sm:text-2xl"
                >
                  {activeStepMeta.title}
                </h2>
                <p className="text-sm text-charcoal-muted">{activeStepMeta.description}</p>
              </header>

              {/* Validation Error Summary */}
              {errorMessages.length > 0 && (
                <Alert tone="error" title="Please check the highlighted fields before continuing">
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs sm:text-sm">
                    {errorMessages.map((msg) => (
                      <li key={msg}>{msg}</li>
                    ))}
                  </ul>
                </Alert>
              )}

              {/* Active Step Panel */}
              {currentStep === 1 && (
                <StepBasicInfo
                  data={formData}
                  errors={errors}
                  onChange={handleFieldChange}
                  onToggleDestination={handleToggleDestination}
                />
              )}

              {currentStep === 2 && (
                <StepBudgetAccommodation
                  data={formData}
                  errors={errors}
                  onChange={handleFieldChange}
                />
              )}

              {currentStep === 3 && (
                <StepTransportation
                  data={formData}
                  errors={errors}
                  onChange={handleFieldChange}
                />
              )}

              {currentStep === 4 && (
                <StepInterestsStyle
                  data={formData}
                  errors={errors}
                  onChange={handleFieldChange}
                  onToggleInterest={handleToggleInterest}
                />
              )}

              {currentStep === 5 && (
                <StepReview
                  data={formData}
                  isSubmitting={isSubmitting}
                  isDuplicateSubmitted={isDuplicateSubmitted}
                  submissionResult={submissionResult}
                  submissionError={submissionError}
                  onEditStep={goToStep}
                  onSubmit={() => {
                    void handleGenerateSubmit();
                  }}
                  onResetForm={handleResetForm}
                />
              )}

              {/* Step Footer Navigation (Back / Next) */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-5">
                <div>
                  {currentStep > 1 ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      disabled={isSubmitting}
                      onClick={handleBack}
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      Back
                    </Button>
                  ) : (
                    <Link
                      to="/destinations"
                      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-forest hover:text-terracotta-dark transition-colors"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      Explore Destinations
                    </Link>
                  )}
                </div>

                {currentStep < 5 && (
                  <Button type="submit" variant="primary" size="md">
                    {currentStep === 4 ? 'Review Trip Plan' : 'Next'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                )}
              </div>
            </form>
          </div>

          {/* Live Compact Summary Sidebar on Steps 1–4 */}
          {currentStep < 5 && (
            <aside
              aria-label="Live trip summary"
              className="space-y-4 rounded-[var(--radius-lg)] border border-border-subtle bg-surface p-5 lg:sticky lg:top-22 lg:col-span-4"
            >
              <div className="border-b border-border-subtle pb-3">
                <h2 className="font-display text-lg font-semibold text-charcoal">
                  Your trip snapshot
                </h2>
                <p className="text-xs text-charcoal-muted">
                  Updates live and saves automatically in this browser.
                </p>
              </div>

              <dl className="divide-y divide-border-subtle text-sm">
                <div className="py-2.5 first:pt-0">
                  <dt className="text-xs font-semibold text-charcoal-muted">Starting city</dt>
                  <dd className="mt-0.5 text-charcoal">
                    {formData.startingCity.trim() || 'Not entered yet'}
                  </dd>
                </div>

                <div className="py-2.5">
                  <dt className="text-xs font-semibold text-charcoal-muted">
                    Destinations ({selectedDestinationNames.length})
                  </dt>
                  <dd className="mt-0.5 text-charcoal">
                    {selectedDestinationNames.length > 0
                      ? selectedDestinationNames.join(' · ')
                      : formData.customDestinationNotes.trim() || 'Select stops in Step 1'}
                  </dd>
                </div>

                <div className="py-2.5">
                  <dt className="text-xs font-semibold text-charcoal-muted">Timing & party</dt>
                  <dd className="mt-0.5 font-mono text-xs text-charcoal tabular-nums">
                    {computedDays ? `${computedDays} day${computedDays === 1 ? '' : 's'}` : 'Timing pending'} ·{' '}
                    {formData.adults + formData.children} traveler
                    {formData.adults + formData.children === 1 ? '' : 's'}
                  </dd>
                </div>

                <div className="py-2.5">
                  <dt className="text-xs font-semibold text-charcoal-muted">Budget & stay</dt>
                  <dd className="mt-0.5 text-charcoal">
                    <span className="font-mono font-semibold text-forest tabular-nums">
                      {formatInrAmount(formData.totalBudgetInr)}
                    </span>{' '}
                    <span className="text-xs text-charcoal-muted">
                      ({formData.budgetScope === 'per-person' ? 'per person' : 'group'})
                    </span>
                    <span className="block text-xs text-charcoal-muted">
                      {getOptionLabel(ACCOMMODATION_OPTIONS, formData.accommodationTier)}
                    </span>
                  </dd>
                </div>

                <div className="py-2.5">
                  <dt className="text-xs font-semibold text-charcoal-muted">Transport & style</dt>
                  <dd className="mt-0.5 text-xs text-charcoal-muted">
                    {getOptionLabel(TRANSPORT_MODE_OPTIONS, formData.transportMode)} ·{' '}
                    {getOptionLabel(COMPANION_OPTIONS, formData.travelCompanion)} ·{' '}
                    {getOptionLabel(PACE_OPTIONS, formData.travelPace)} pace
                  </dd>
                </div>

                <div className="py-2.5 last:pb-0">
                  <dt className="text-xs font-semibold text-charcoal-muted">Interests</dt>
                  <dd className="mt-0.5 font-mono text-xs text-charcoal-muted tabular-nums">
                    {formData.interests.length > 0
                      ? `${formData.interests.length} selected`
                      : 'Choose in Step 4'}
                  </dd>
                </div>
              </dl>
            </aside>
          )}
        </div>
      </PageContainer>
    </div>
  );
}
