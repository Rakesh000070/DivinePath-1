import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

export type ButtonVariant = 'primary' | 'secondary' | 'terracotta' | 'text' | 'inverse';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BASE_CLASSES =
  'inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap shrink-0 rounded-[var(--radius-md)] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta disabled:opacity-55 disabled:pointer-events-none cursor-pointer';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-forest text-surface hover:bg-forest-hover',
  secondary:
    'bg-surface text-forest border border-border-strong hover:bg-ivory-muted hover:border-forest',
  terracotta: 'bg-terracotta-dark text-surface hover:bg-forest',
  text: 'bg-transparent text-forest hover:text-terracotta-dark px-1 py-1 rounded-[var(--radius-sm)]',
  inverse:
    'bg-ivory text-forest hover:bg-surface border border-transparent',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-10 px-4 py-2 text-sm',
  md: 'min-h-11 px-5 py-2.5 text-sm',
  lg: 'min-h-12 px-6 py-3 text-base',
};

function getButtonClasses(variant: ButtonVariant, size: ButtonSize, className?: string): string {
  const sizeClass = variant === 'text' ? 'min-h-10 text-sm' : SIZE_CLASSES[size];
  return [BASE_CLASSES, VARIANT_CLASSES[variant], sizeClass, className ?? ''].join(' ').trim();
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={getButtonClasses(variant, size, className)} {...rest}>
      {children}
    </button>
  );
}

export interface LinkButtonProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function LinkButton({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...rest
}: LinkButtonProps) {
  return (
    <Link className={getButtonClasses(variant, size, className)} {...rest}>
      {children}
    </Link>
  );
}
