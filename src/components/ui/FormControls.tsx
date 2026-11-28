import type {
  InputHTMLAttributes,
  LabelHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

export function Label({ required, className = '', children, ...rest }: LabelProps) {
  return (
    <label
      className={`block text-sm font-semibold text-charcoal ${className}`.trim()}
      {...rest}
    >
      {children}
      {required && (
        <span className="ml-1 text-terracotta-dark" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

const CONTROL_BASE =
  'w-full rounded-[var(--radius-md)] border bg-surface px-4 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted/70 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-terracotta disabled:bg-ivory-muted disabled:cursor-not-allowed';

function getControlBorder(hasError?: boolean): string {
  return hasError
    ? 'border-status-error focus-visible:outline-status-error'
    : 'border-border-strong hover:border-forest focus:border-forest';
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export function Input({ hasError, className = '', ...rest }: InputProps) {
  return (
    <input
      aria-invalid={hasError || undefined}
      className={`${CONTROL_BASE} min-h-11 ${getControlBorder(hasError)} ${className}`.trim()}
      {...rest}
    />
  );
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export function Select({ hasError, className = '', children, ...rest }: SelectProps) {
  return (
    <select
      aria-invalid={hasError || undefined}
      className={`${CONTROL_BASE} min-h-11 ${getControlBorder(hasError)} ${className}`.trim()}
      {...rest}
    >
      {children}
    </select>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export function Textarea({ hasError, className = '', ...rest }: TextareaProps) {
  return (
    <textarea
      aria-invalid={hasError || undefined}
      className={`${CONTROL_BASE} min-h-28 resize-y ${getControlBorder(hasError)} ${className}`.trim()}
      {...rest}
    />
  );
}

export interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export function FormField({ id, label, required, hint, error, children }: FormFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-status-error">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-charcoal-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
