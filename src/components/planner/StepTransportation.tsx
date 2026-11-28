import { FormField, Textarea } from '@/src/components/ui/FormControls';
import {
  TRANSPORT_COST_BASIS_OPTIONS,
  TRANSPORT_MODE_OPTIONS,
} from '@/src/lib/tripPlannerValidation';
import type {
  TripPlanFormData,
  TripPlanValidationErrors,
} from '@/src/types/tripPlanner';

export interface StepTransportationProps {
  data: TripPlanFormData;
  errors: TripPlanValidationErrors;
  onChange: <K extends keyof TripPlanFormData>(field: K, value: TripPlanFormData[K]) => void;
}

export function StepTransportation({ data, errors, onChange }: StepTransportationProps) {
  return (
    <div className="space-y-7">
      {/* Primary Transportation Mode */}
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-charcoal">
          Preferred mode of transportation
          <span className="ml-1 text-terracotta-dark" aria-hidden="true">
            *
          </span>
        </legend>

        <div className="grid gap-3 sm:grid-cols-2">
          {TRANSPORT_MODE_OPTIONS.map((option) => {
            const checked = data.transportMode === option.value;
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
                  name="transportMode"
                  value={option.value}
                  checked={checked}
                  onChange={() => onChange('transportMode', option.value)}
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

        {errors.transportMode && (
          <p role="alert" className="text-xs font-medium text-status-error">
            {errors.transportMode}
          </p>
        )}
      </fieldset>

      {/* Estimated vs Verified Transportation Cost Basis */}
      <fieldset className="space-y-3 border-t border-border-subtle pt-6">
        <legend className="text-sm font-semibold text-charcoal">
          Transportation cost data basis
          <span className="ml-1 text-terracotta-dark" aria-hidden="true">
            *
          </span>
        </legend>

        <div className="grid gap-3 sm:grid-cols-2">
          {TRANSPORT_COST_BASIS_OPTIONS.map((option) => {
            const checked = data.transportCostBasis === option.value;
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
                  name="transportCostBasis"
                  value={option.value}
                  checked={checked}
                  onChange={() => onChange('transportCostBasis', option.value)}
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

        {errors.transportCostBasis && (
          <p role="alert" className="text-xs font-medium text-status-error">
            {errors.transportCostBasis}
          </p>
        )}
      </fieldset>

      {/* Optional Transport Context Notes */}
      <div className="border-t border-border-subtle pt-6">
        <FormField
          id="planner-transport-notes"
          label="Transportation notes (optional)"
          hint="Add any booked train/flight arrival hub, luggage considerations, or highway stops."
          error={errors.transportNotes}
        >
          <Textarea
            id="planner-transport-notes"
            rows={3}
            maxLength={240}
            value={data.transportNotes}
            hasError={Boolean(errors.transportNotes)}
            onChange={(event) => onChange('transportNotes', event.target.value)}
            placeholder="e.g., Arriving at Bhubaneswar Railway Station in the morning; prefer daytime road drives..."
            className="min-h-22"
          />
        </FormField>
      </div>
    </div>
  );
}
