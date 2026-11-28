import { Check } from 'lucide-react';
import { TRIP_PLANNER_STEPS } from '@/src/lib/tripPlannerValidation';
import type { TripPlannerStepId } from '@/src/types/tripPlanner';

export interface PlannerStepperProps {
  currentStep: TripPlannerStepId;
  highestVisitedStep: TripPlannerStepId;
  completedSteps: Record<TripPlannerStepId, boolean>;
  onSelectStep: (step: TripPlannerStepId) => void;
  disabled?: boolean;
}

export function PlannerStepper({
  currentStep,
  highestVisitedStep,
  completedSteps,
  onSelectStep,
  disabled = false,
}: PlannerStepperProps) {
  const progressPercent = Math.round(((currentStep - 1) / (TRIP_PLANNER_STEPS.length - 1)) * 100);

  return (
    <div className="space-y-3 rounded-[var(--radius-lg)] border border-border-subtle bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-muted">
        <span className="font-mono font-medium text-forest tabular-nums">
          Step {currentStep} of {TRIP_PLANNER_STEPS.length}
        </span>
        <span className="font-medium text-charcoal">
          {TRIP_PLANNER_STEPS[currentStep - 1].title}
        </span>
        <span className="font-mono tabular-nums">{progressPercent}% through setup</span>
      </div>

      {/* Linear progress bar */}
      <div
        role="progressbar"
        aria-label="Trip planner progress"
        aria-valuemin={1}
        aria-valuemax={TRIP_PLANNER_STEPS.length}
        aria-valuenow={currentStep}
        className="h-1.5 w-full overflow-hidden rounded-full bg-ivory-muted"
      >
        <div
          className="h-full rounded-full bg-forest transition-all duration-200"
          style={{ width: `${Math.max(12, Math.round((currentStep / TRIP_PLANNER_STEPS.length) * 100))}%` }}
        />
      </div>

      {/* Step navigation list */}
      <nav aria-label="Trip planner steps">
        <ol className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {TRIP_PLANNER_STEPS.map((step) => {
            const isCurrent = step.id === currentStep;
            const isCompleted = completedSteps[step.id] && step.id < currentStep;
            const isReachable = !disabled && (step.id <= highestVisitedStep || step.id < currentStep);

            return (
              <li key={step.id}>
                <button
                  type="button"
                  disabled={!isReachable && !isCurrent}
                  aria-current={isCurrent ? 'step' : undefined}
                  aria-label={`Step ${step.id}: ${step.title}${isCompleted ? ' (completed)' : isCurrent ? ' (current)' : ''}`}
                  onClick={() => {
                    if (isReachable && !isCurrent) {
                      onSelectStep(step.id);
                    }
                  }}
                  className={[
                    'flex min-h-11 w-full flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] border px-1.5 py-2 text-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta sm:flex-row sm:justify-start sm:gap-2 sm:px-3',
                    isCurrent
                      ? 'border-forest bg-forest text-ivory'
                      : isCompleted
                        ? 'border-border-strong bg-ivory text-forest hover:border-forest cursor-pointer'
                        : isReachable
                          ? 'border-border-subtle bg-surface text-charcoal hover:border-forest cursor-pointer'
                          : 'border-border-subtle bg-ivory/40 text-charcoal-muted/70 cursor-not-allowed',
                  ].join(' ')}
                >
                  <span
                    aria-hidden="true"
                    className={[
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold tabular-nums',
                      isCurrent
                        ? 'bg-ivory text-forest'
                        : isCompleted
                          ? 'bg-forest text-ivory'
                          : 'border border-border-strong bg-surface text-charcoal-muted',
                    ].join(' ')}
                  >
                    {isCompleted ? <Check className="h-3 w-3" /> : step.id}
                  </span>
                  <span className="truncate text-[11px] font-semibold leading-tight sm:text-xs">
                    {step.shortTitle}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}
