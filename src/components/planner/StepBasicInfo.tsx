import { Link } from 'react-router-dom';
import { Check, Minus, Plus } from 'lucide-react';
import { FormField, Input, Label } from '@/src/components/ui/FormControls';
import { DESTINATIONS } from '@/src/data/odishaData';
import {
  BUDGET_SCOPE_OPTIONS,
  MAX_ADULTS,
  MAX_CHILDREN,
  MAX_DURATION_DAYS,
  MIN_ADULTS,
  MIN_CHILDREN,
  MIN_DURATION_DAYS,
  STARTING_CITY_SUGGESTIONS,
  computeTripDays,
  getLocalTodayIso,
} from '@/src/lib/tripPlannerValidation';
import type {
  TripPlanFormData,
  TripPlanValidationErrors,
} from '@/src/types/tripPlanner';

export interface StepBasicInfoProps {
  data: TripPlanFormData;
  errors: TripPlanValidationErrors;
  onChange: <K extends keyof TripPlanFormData>(field: K, value: TripPlanFormData[K]) => void;
  onToggleDestination: (slug: string) => void;
}

export function StepBasicInfo({
  data,
  errors,
  onChange,
  onToggleDestination,
}: StepBasicInfoProps) {
  const todayIso = getLocalTodayIso();
  const computedDays = computeTripDays(data);

  function adjustNumber(
    field: 'adults' | 'children' | 'durationDays',
    delta: number,
    min: number,
    max: number,
  ) {
    const next = Math.min(max, Math.max(min, data[field] + delta));
    onChange(field, next);
  }

  return (
    <div className="space-y-7">
      {/* Starting City */}
      <FormField
        id="planner-starting-city"
        label="Starting city"
        required
        hint="Enter the city you are travelling from—inside Odisha or anywhere in India."
        error={errors.startingCity}
      >
        <Input
          id="planner-starting-city"
          type="text"
          list="starting-city-suggestions"
          value={data.startingCity}
          hasError={Boolean(errors.startingCity)}
          aria-describedby={
            errors.startingCity ? 'planner-starting-city-error' : 'planner-starting-city-hint'
          }
          onChange={(event) => onChange('startingCity', event.target.value)}
          placeholder="e.g., Bhubaneswar, Kolkata, Hyderabad, New Delhi..."
          autoComplete="address-level2"
        />
        <datalist id="starting-city-suggestions">
          {STARTING_CITY_SUGGESTIONS.map((city) => (
            <option key={city} value={city} />
          ))}
        </datalist>
      </FormField>

      {/* Destination Preferences */}
      <fieldset className="space-y-3 border-t border-border-subtle pt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <legend className="text-sm font-semibold text-charcoal">
            Odisha destination preferences
            <span className="ml-1 text-terracotta-dark" aria-hidden="true">
              *
            </span>
          </legend>
          <div className="flex items-center gap-3 text-xs">
            <span className="font-mono text-charcoal-muted tabular-nums">
              {data.selectedDestinationSlugs.length} selected
            </span>
            <Link
              to="/destinations"
              className="font-semibold text-forest underline underline-offset-4 hover:text-terracotta-dark"
            >
              Browse destination guides
            </Link>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-charcoal-muted">
          Choose one or more curated Odisha stops (synced with your Explore Destinations shortlist)
          or note additional towns/regions below.
        </p>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {DESTINATIONS.map((destination) => {
            const selected = data.selectedDestinationSlugs.includes(destination.slug);
            return (
              <label
                key={destination.slug}
                className={[
                  'flex min-h-12 items-start gap-2.5 rounded-[var(--radius-md)] border px-3 py-2.5 transition-colors duration-150 cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-terracotta',
                  selected
                    ? 'border-forest bg-ivory text-charcoal'
                    : 'border-border-subtle bg-surface text-charcoal hover:border-border-strong',
                ].join(' ')}
              >
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => onToggleDestination(destination.slug)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={[
                    'mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-[4px] border transition-colors',
                    selected
                      ? 'border-forest bg-forest text-ivory'
                      : 'border-border-strong bg-surface',
                  ].join(' ')}
                >
                  {selected && <Check className="h-3 w-3" />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-charcoal">
                    {destination.name}
                  </span>
                  <span className="block truncate text-xs text-charcoal-muted">
                    {destination.region} · {destination.suggestedDuration}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        <div className="pt-1 space-y-1.5">
          <Label htmlFor="planner-custom-destinations">
            Additional destination or circuit notes (optional)
          </Label>
          <Input
            id="planner-custom-destinations"
            type="text"
            value={data.customDestinationNotes}
            hasError={Boolean(errors.destinationPreferences)}
            onChange={(event) => onChange('customDestinationNotes', event.target.value)}
            placeholder="e.g., Raghurajpur heritage village, Bhitarkanika, Satkosia Gorge..."
          />
        </div>

        {errors.destinationPreferences && (
          <p role="alert" className="text-xs font-medium text-status-error">
            {errors.destinationPreferences}
          </p>
        )}
      </fieldset>

      {/* Travel Dates or Duration */}
      <fieldset className="space-y-4 border-t border-border-subtle pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <legend className="text-sm font-semibold text-charcoal">
            Travel dates or trip duration
            <span className="ml-1 text-terracotta-dark" aria-hidden="true">
              *
            </span>
          </legend>

          <div
            role="group"
            aria-label="Choose timing input mode"
            className="inline-flex rounded-[var(--radius-md)] border border-border-subtle bg-ivory p-1"
          >
            <button
              type="button"
              aria-pressed={data.timingMode === 'duration'}
              onClick={() => onChange('timingMode', 'duration')}
              className={[
                'min-h-9 rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                data.timingMode === 'duration'
                  ? 'bg-forest text-ivory'
                  : 'text-charcoal-muted hover:text-charcoal',
              ].join(' ')}
            >
              Trip duration
            </button>
            <button
              type="button"
              aria-pressed={data.timingMode === 'dates'}
              onClick={() => onChange('timingMode', 'dates')}
              className={[
                'min-h-9 rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                data.timingMode === 'dates'
                  ? 'bg-forest text-ivory'
                  : 'text-charcoal-muted hover:text-charcoal',
              ].join(' ')}
            >
              Specific dates
            </button>
          </div>
        </div>

        {data.timingMode === 'duration' ? (
          <div className="max-w-xs space-y-2">
            <Label htmlFor="planner-duration-days">Number of days ({MIN_DURATION_DAYS}–{MAX_DURATION_DAYS})</Label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease trip duration by one day"
                disabled={data.durationDays <= MIN_DURATION_DAYS}
                onClick={() =>
                  adjustNumber('durationDays', -1, MIN_DURATION_DAYS, MAX_DURATION_DAYS)
                }
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border-strong bg-surface text-forest hover:bg-ivory-muted disabled:opacity-45 cursor-pointer"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <Input
                id="planner-duration-days"
                type="number"
                min={MIN_DURATION_DAYS}
                max={MAX_DURATION_DAYS}
                step={1}
                value={Number.isNaN(data.durationDays) ? '' : data.durationDays}
                hasError={Boolean(errors.durationDays)}
                onChange={(event) => {
                  const parsed = event.target.value === '' ? NaN : Number(event.target.value);
                  onChange('durationDays', parsed);
                }}
                className="text-center font-mono tabular-nums"
              />
              <button
                type="button"
                aria-label="Increase trip duration by one day"
                disabled={data.durationDays >= MAX_DURATION_DAYS}
                onClick={() =>
                  adjustNumber('durationDays', 1, MIN_DURATION_DAYS, MAX_DURATION_DAYS)
                }
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border-strong bg-surface text-forest hover:bg-ivory-muted disabled:opacity-45 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {errors.durationDays ? (
              <p role="alert" className="text-xs font-medium text-status-error">
                {errors.durationDays}
              </p>
            ) : (
              <p className="text-xs text-charcoal-muted">
                Flexible trip length—useful when exact dates are not fixed yet.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="planner-start-date"
                label="Start date"
                required
                error={errors.startDate}
              >
                <Input
                  id="planner-start-date"
                  type="date"
                  min={todayIso}
                  value={data.startDate}
                  hasError={Boolean(errors.startDate)}
                  onChange={(event) => onChange('startDate', event.target.value)}
                />
              </FormField>

              <FormField id="planner-end-date" label="End date" required error={errors.endDate}>
                <Input
                  id="planner-end-date"
                  type="date"
                  min={data.startDate || todayIso}
                  value={data.endDate}
                  hasError={Boolean(errors.endDate)}
                  onChange={(event) => onChange('endDate', event.target.value)}
                />
              </FormField>
            </div>

            {computedDays !== null && !errors.startDate && !errors.endDate && (
              <p className="font-mono text-xs text-forest tabular-nums">
                Selected window: {computedDays} day{computedDays === 1 ? '' : 's'}
              </p>
            )}
          </div>
        )}
      </fieldset>

      {/* Travelers: Adults & Children */}
      <fieldset className="space-y-3 border-t border-border-subtle pt-6">
        <legend className="text-sm font-semibold text-charcoal">
          Travelers
          <span className="ml-1 text-terracotta-dark" aria-hidden="true">
            *
          </span>
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="planner-adults">Adults (12+ years)</Label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease number of adults"
                disabled={data.adults <= MIN_ADULTS}
                onClick={() => adjustNumber('adults', -1, MIN_ADULTS, MAX_ADULTS)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border-strong bg-surface text-forest hover:bg-ivory-muted disabled:opacity-45 cursor-pointer"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <Input
                id="planner-adults"
                type="number"
                min={MIN_ADULTS}
                max={MAX_ADULTS}
                step={1}
                value={Number.isNaN(data.adults) ? '' : data.adults}
                hasError={Boolean(errors.adults)}
                onChange={(event) => {
                  const parsed = event.target.value === '' ? NaN : Number(event.target.value);
                  onChange('adults', parsed);
                }}
                className="text-center font-mono tabular-nums"
              />
              <button
                type="button"
                aria-label="Increase number of adults"
                disabled={data.adults >= MAX_ADULTS}
                onClick={() => adjustNumber('adults', 1, MIN_ADULTS, MAX_ADULTS)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border-strong bg-surface text-forest hover:bg-ivory-muted disabled:opacity-45 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {errors.adults && (
              <p role="alert" className="text-xs font-medium text-status-error">
                {errors.adults}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="planner-children">Children (under 12)</Label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease number of children"
                disabled={data.children <= MIN_CHILDREN}
                onClick={() => adjustNumber('children', -1, MIN_CHILDREN, MAX_CHILDREN)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border-strong bg-surface text-forest hover:bg-ivory-muted disabled:opacity-45 cursor-pointer"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <Input
                id="planner-children"
                type="number"
                min={MIN_CHILDREN}
                max={MAX_CHILDREN}
                step={1}
                value={Number.isNaN(data.children) ? '' : data.children}
                hasError={Boolean(errors.children)}
                onChange={(event) => {
                  const parsed = event.target.value === '' ? NaN : Number(event.target.value);
                  onChange('children', parsed);
                }}
                className="text-center font-mono tabular-nums"
              />
              <button
                type="button"
                aria-label="Increase number of children"
                disabled={data.children >= MAX_CHILDREN}
                onClick={() => adjustNumber('children', 1, MIN_CHILDREN, MAX_CHILDREN)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border-strong bg-surface text-forest hover:bg-ivory-muted disabled:opacity-45 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {errors.children && (
              <p role="alert" className="text-xs font-medium text-status-error">
                {errors.children}
              </p>
            )}
          </div>
        </div>
      </fieldset>

      {/* Budget Scope & Travel To/From Odisha Inclusion */}
      <div className="grid gap-6 border-t border-border-subtle pt-6 md:grid-cols-2">
        <fieldset className="space-y-2.5">
          <legend className="text-sm font-semibold text-charcoal">
            Budget calculation basis
            <span className="ml-1 text-terracotta-dark" aria-hidden="true">
              *
            </span>
          </legend>
          <div className="space-y-2">
            {BUDGET_SCOPE_OPTIONS.map((option) => {
              const checked = data.budgetScope === option.value;
              return (
                <label
                  key={option.value}
                  className={[
                    'flex items-start gap-3 rounded-[var(--radius-md)] border p-3 transition-colors cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-terracotta',
                    checked
                      ? 'border-forest bg-ivory'
                      : 'border-border-subtle bg-surface hover:border-border-strong',
                  ].join(' ')}
                >
                  <input
                    type="radio"
                    name="budgetScope"
                    value={option.value}
                    checked={checked}
                    onChange={() => onChange('budgetScope', option.value)}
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
                    <span className="block text-sm font-semibold text-charcoal">
                      {option.label}
                    </span>
                    <span className="block text-xs leading-relaxed text-charcoal-muted">
                      {option.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-2.5">
          <legend className="text-sm font-semibold text-charcoal">
            Does your budget include travel to and from Odisha?
            <span className="ml-1 text-terracotta-dark" aria-hidden="true">
              *
            </span>
          </legend>
          <div className="space-y-2">
            {[
              {
                value: true,
                label: 'Yes, includes travel to & from Odisha',
                description: 'Count arrival and return train, flight, or highway travel in the budget.',
              },
              {
                value: false,
                label: 'No, covers expenses within Odisha only',
                description: 'Focus the budget on stays, local transfers, food, and sightseeing in Odisha.',
              },
            ].map((option) => {
              const checked = data.includesTravelToOdisha === option.value;
              return (
                <label
                  key={String(option.value)}
                  className={[
                    'flex items-start gap-3 rounded-[var(--radius-md)] border p-3 transition-colors cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-terracotta',
                    checked
                      ? 'border-forest bg-ivory'
                      : 'border-border-subtle bg-surface hover:border-border-strong',
                  ].join(' ')}
                >
                  <input
                    type="radio"
                    name="includesTravelToOdisha"
                    value={String(option.value)}
                    checked={checked}
                    onChange={() => onChange('includesTravelToOdisha', option.value)}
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
                    <span className="block text-sm font-semibold text-charcoal">
                      {option.label}
                    </span>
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
    </div>
  );
}
