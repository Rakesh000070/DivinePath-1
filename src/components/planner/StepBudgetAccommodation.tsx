import { IndianRupee } from 'lucide-react';
import { FormField, Input } from '@/src/components/ui/FormControls';
import {
  ACCOMMODATION_OPTIONS,
  BUDGET_FLEXIBILITY_OPTIONS,
  MAX_BUDGET_INR,
  MIN_BUDGET_INR,
  PRIORITY_BALANCE_OPTIONS,
  formatInrAmount,
  parseBudgetInr,
} from '@/src/lib/tripPlannerValidation';
import type {
  TripPlanFormData,
  TripPlanValidationErrors,
} from '@/src/types/tripPlanner';

export interface StepBudgetAccommodationProps {
  data: TripPlanFormData;
  errors: TripPlanValidationErrors;
  onChange: <K extends keyof TripPlanFormData>(field: K, value: TripPlanFormData[K]) => void;
}

export function StepBudgetAccommodation({
  data,
  errors,
  onChange,
}: StepBudgetAccommodationProps) {
  const parsedBudget = parseBudgetInr(data.totalBudgetInr);
  const totalTravelers = Math.max(
    1,
    (Number.isFinite(data.adults) ? data.adults : 1) +
      (Number.isFinite(data.children) ? data.children : 0),
  );

  const budgetLabel =
    data.budgetScope === 'per-person'
      ? 'Target per-person budget (INR)'
      : 'Total group budget (INR)';

  const derivedBudgetContext =
    parsedBudget !== null && parsedBudget >= MIN_BUDGET_INR && parsedBudget <= MAX_BUDGET_INR
      ? data.budgetScope === 'per-person'
        ? `Entered amount equals ${formatInrAmount(parsedBudget * totalTravelers)} combined across ${totalTravelers} traveler${totalTravelers === 1 ? '' : 's'}.`
        : totalTravelers > 1
          ? `Entered amount averages ${formatInrAmount(Math.round(parsedBudget / totalTravelers))} per traveler across ${totalTravelers} travelers.`
          : `Entered amount for 1 traveler: ${formatInrAmount(parsedBudget)}.`
      : `Enter a planning target between ${formatInrAmount(MIN_BUDGET_INR)} and ${formatInrAmount(MAX_BUDGET_INR)} (planning input only, not live pricing).`;

  return (
    <div className="space-y-7">
      {/* Total Budget in INR */}
      <div className="max-w-md">
        <FormField
          id="planner-budget-inr"
          label={budgetLabel}
          required
          hint={derivedBudgetContext}
          error={errors.totalBudgetInr}
        >
          <div className="relative">
            <IndianRupee
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted"
              aria-hidden="true"
            />
            <Input
              id="planner-budget-inr"
              type="text"
              inputMode="numeric"
              value={data.totalBudgetInr}
              hasError={Boolean(errors.totalBudgetInr)}
              aria-describedby={
                errors.totalBudgetInr ? 'planner-budget-inr-error' : 'planner-budget-inr-hint'
              }
              onChange={(event) => {
                // Allow digits and commas cleanly while preserving user input
                const cleaned = event.target.value.replace(/[^\d,]/g, '');
                onChange('totalBudgetInr', cleaned);
              }}
              placeholder="e.g., 25000"
              className="pl-10 font-mono tabular-nums"
            />
          </div>
        </FormField>
      </div>

      {/* Budget Flexibility */}
      <fieldset className="space-y-3 border-t border-border-subtle pt-6">
        <legend className="text-sm font-semibold text-charcoal">
          Budget flexibility
          <span className="ml-1 text-terracotta-dark" aria-hidden="true">
            *
          </span>
        </legend>

        <div className="grid gap-3 sm:grid-cols-3">
          {BUDGET_FLEXIBILITY_OPTIONS.map((option) => {
            const checked = data.budgetFlexibility === option.value;
            return (
              <label
                key={option.value}
                className={[
                  'flex flex-col gap-1.5 rounded-[var(--radius-md)] border p-3.5 transition-colors cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-terracotta',
                  checked
                    ? 'border-forest bg-ivory'
                    : 'border-border-subtle bg-surface hover:border-border-strong',
                ].join(' ')}
              >
                <input
                  type="radio"
                  name="budgetFlexibility"
                  value={option.value}
                  checked={checked}
                  onChange={() => onChange('budgetFlexibility', option.value)}
                  className="sr-only"
                />
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-charcoal">{option.label}</span>
                  <span
                    aria-hidden="true"
                    className={[
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                      checked ? 'border-forest bg-forest' : 'border-border-strong bg-surface',
                    ].join(' ')}
                  >
                    {checked && <span className="h-1.5 w-1.5 rounded-full bg-ivory" />}
                  </span>
                </span>
                <span className="text-xs leading-relaxed text-charcoal-muted">
                  {option.description}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Accommodation Preference */}
      <fieldset className="space-y-3 border-t border-border-subtle pt-6">
        <legend className="text-sm font-semibold text-charcoal">
          Accommodation category
          <span className="ml-1 text-terracotta-dark" aria-hidden="true">
            *
          </span>
        </legend>

        <div className="grid gap-3 sm:grid-cols-3">
          {ACCOMMODATION_OPTIONS.map((option) => {
            const checked = data.accommodationTier === option.value;
            return (
              <label
                key={option.value}
                className={[
                  'flex flex-col gap-1.5 rounded-[var(--radius-md)] border p-3.5 transition-colors cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-terracotta',
                  checked
                    ? 'border-forest bg-ivory'
                    : 'border-border-subtle bg-surface hover:border-border-strong',
                ].join(' ')}
              >
                <input
                  type="radio"
                  name="accommodationTier"
                  value={option.value}
                  checked={checked}
                  onChange={() => onChange('accommodationTier', option.value)}
                  className="sr-only"
                />
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-charcoal">{option.label}</span>
                  <span
                    aria-hidden="true"
                    className={[
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                      checked ? 'border-forest bg-forest' : 'border-border-strong bg-surface',
                    ].join(' ')}
                  >
                    {checked && <span className="h-1.5 w-1.5 rounded-full bg-ivory" />}
                  </span>
                </span>
                <span className="text-xs leading-relaxed text-charcoal-muted">
                  {option.description}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Affordability vs Comfort vs Sightseeing */}
      <fieldset className="space-y-3 border-t border-border-subtle pt-6">
        <legend className="text-sm font-semibold text-charcoal">
          Affordability vs. comfort vs. sightseeing priority
          <span className="ml-1 text-terracotta-dark" aria-hidden="true">
            *
          </span>
        </legend>

        <div className="grid gap-3 sm:grid-cols-2">
          {PRIORITY_BALANCE_OPTIONS.map((option) => {
            const checked = data.priorityBalance === option.value;
            return (
              <label
                key={option.value}
                className={[
                  'flex items-start gap-3 rounded-[var(--radius-md)] border p-3.5 transition-colors cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-terracotta',
                  checked
                    ? 'border-forest bg-ivory'
                    : 'border-border-subtle bg-surface hover:border-border-strong',
                ].join(' ')}
              >
                <input
                  type="radio"
                  name="priorityBalance"
                  value={option.value}
                  checked={checked}
                  onChange={() => onChange('priorityBalance', option.value)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={[
                    'mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border',
                    checked ? 'border-forest bg-forest' : 'border-border-strong bg-surface',
                  ].join(' ')}
                >
                  {checked && <span className="h-1.5 w-1.5 rounded-full bg-ivory" />}
                </span>
                <span className="space-y-0.5">
                  <span className="block text-sm font-semibold text-charcoal">{option.label}</span>
                  <span className="block text-xs leading-relaxed text-charcoal-muted">
                    {option.description}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
