import { Check } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { FormField, Textarea } from '@/src/components/ui/FormControls';
import {
  COMPANION_OPTIONS,
  INTEREST_OPTIONS,
  PACE_OPTIONS,
} from '@/src/lib/tripPlannerValidation';
import type {
  TripInterestSlug,
  TripPlanFormData,
  TripPlanValidationErrors,
} from '@/src/types/tripPlanner';

export interface StepInterestsStyleProps {
  data: TripPlanFormData;
  errors: TripPlanValidationErrors;
  onChange: <K extends keyof TripPlanFormData>(field: K, value: TripPlanFormData[K]) => void;
  onToggleInterest: (interest: TripInterestSlug) => void;
}

export function StepInterestsStyle({
  data,
  errors,
  onChange,
  onToggleInterest,
}: StepInterestsStyleProps) {
  return (
    <div className="space-y-7">
      {/* Interests Multi-Select */}
      <fieldset className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <legend className="text-sm font-semibold text-charcoal">
            Travel interests
            <span className="ml-1 text-terracotta-dark" aria-hidden="true">
              *
            </span>
          </legend>
          <div className="flex items-center gap-3 text-xs">
            <span className="font-mono text-charcoal-muted tabular-nums">
              {data.interests.length} of {INTEREST_OPTIONS.length} selected
            </span>
            {data.interests.length > 0 && (
              <Button
                variant="text"
                size="sm"
                onClick={() => onChange('interests', [])}
                className="min-h-8 text-xs"
              >
                Clear
              </Button>
            )}
          </div>
        </div>

        <p className="text-xs leading-relaxed text-charcoal-muted">
          Choose at least one theme to prioritize in your Odisha route.
        </p>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {INTEREST_OPTIONS.map((interest) => {
            const checked = data.interests.includes(interest.value);
            return (
              <label
                key={interest.value}
                className={[
                  'flex min-h-11 items-center gap-2.5 rounded-[var(--radius-md)] border px-3 py-2 text-sm transition-colors cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-terracotta',
                  checked
                    ? 'border-forest bg-ivory font-medium text-charcoal'
                    : 'border-border-subtle bg-surface text-charcoal hover:border-border-strong',
                ].join(' ')}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleInterest(interest.value)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={[
                    'flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-[4px] border transition-colors',
                    checked
                      ? 'border-forest bg-forest text-ivory'
                      : 'border-border-strong bg-surface',
                  ].join(' ')}
                >
                  {checked && <Check className="h-3 w-3" />}
                </span>
                <span className="leading-snug">{interest.label}</span>
              </label>
            );
          })}
        </div>

        {errors.interests && (
          <p role="alert" className="text-xs font-medium text-status-error">
            {errors.interests}
          </p>
        )}
      </fieldset>

      {/* Travel Companion Type */}
      <fieldset className="space-y-3 border-t border-border-subtle pt-6">
        <legend className="text-sm font-semibold text-charcoal">
          Who are you travelling with?
          <span className="ml-1 text-terracotta-dark" aria-hidden="true">
            *
          </span>
        </legend>

        <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {COMPANION_OPTIONS.map((option) => {
            const checked = data.travelCompanion === option.value;
            return (
              <label
                key={option.value}
                className={[
                  'flex min-h-11 items-center justify-between gap-2 rounded-[var(--radius-md)] border px-3.5 py-2.5 text-sm transition-colors cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-terracotta',
                  checked
                    ? 'border-forest bg-ivory font-semibold text-charcoal'
                    : 'border-border-subtle bg-surface text-charcoal hover:border-border-strong',
                ].join(' ')}
              >
                <input
                  type="radio"
                  name="travelCompanion"
                  value={option.value}
                  checked={checked}
                  onChange={() => onChange('travelCompanion', option.value)}
                  className="sr-only"
                />
                <span className="whitespace-nowrap">{option.label}</span>
                <span
                  aria-hidden="true"
                  className={[
                    'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                    checked ? 'border-forest bg-forest' : 'border-border-strong bg-surface',
                  ].join(' ')}
                >
                  {checked && <span className="h-1.5 w-1.5 rounded-full bg-ivory" />}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Travel Pace */}
      <fieldset className="space-y-3 border-t border-border-subtle pt-6">
        <legend className="text-sm font-semibold text-charcoal">
          Preferred travel pace
          <span className="ml-1 text-terracotta-dark" aria-hidden="true">
            *
          </span>
        </legend>

        <div className="grid gap-3 sm:grid-cols-3">
          {PACE_OPTIONS.map((option) => {
            const checked = data.travelPace === option.value;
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
                  name="travelPace"
                  value={option.value}
                  checked={checked}
                  onChange={() => onChange('travelPace', option.value)}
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

      {/* Optional Dietary & Accessibility Requirements */}
      <div className="grid gap-5 border-t border-border-subtle pt-6 md:grid-cols-2">
        <FormField
          id="planner-dietary"
          label="Dietary requirements (optional)"
          hint="e.g., Vegetarian, satvik / temple-friendly meals, no onion-garlic, allergies."
          error={errors.dietaryRequirements}
        >
          <Textarea
            id="planner-dietary"
            rows={3}
            maxLength={300}
            value={data.dietaryRequirements}
            hasError={Boolean(errors.dietaryRequirements)}
            onChange={(event) => onChange('dietaryRequirements', event.target.value)}
            placeholder="Share any dietary preferences or food restrictions..."
            className="min-h-24"
          />
        </FormField>

        <FormField
          id="planner-accessibility"
          label="Accessibility requirements (optional)"
          hint="e.g., Minimal stair climbing, senior-friendly pacing, wheelchair access needs."
          error={errors.accessibilityRequirements}
        >
          <Textarea
            id="planner-accessibility"
            rows={3}
            maxLength={300}
            value={data.accessibilityRequirements}
            hasError={Boolean(errors.accessibilityRequirements)}
            onChange={(event) => onChange('accessibilityRequirements', event.target.value)}
            placeholder="Share any mobility, medical, or comfort needs..."
            className="min-h-24"
          />
        </FormField>
      </div>
    </div>
  );
}
