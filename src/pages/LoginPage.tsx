import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2, LogIn, LogOut, MapPin } from 'lucide-react';
import AuthSectionThree from '@/components/ui/auth-section-3';
import { Button, LinkButton } from '@/src/components/ui/Button';
import { Alert } from '@/src/components/ui/Feedback';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { useAuth } from '@/src/lib/authContext';
import { ApiClientError } from '@/src/types/auth';

interface LocationState {
  from?: string;
  notice?: string;
}

function getSafeRedirectTarget(raw: unknown): string {
  if (typeof raw !== 'string') return '/my-trips';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/my-trips';
  if (trimmed === '/login' || trimmed === '/register') return '/my-trips';
  return trimmed;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  useDocumentTitle('Sign In');
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, login, logout } = useAuth();

  const navState = (location.state as LocationState | null) ?? null;
  const redirectTo = getSafeRedirectTarget(navState?.from);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedEmail = email.trim();
    const nextErrors: { email?: string; password?: string } = {};

    if (!trimmedEmail) {
      nextErrors.email = 'Enter your email address.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Enter your password.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setServerError(null);
      return;
    }

    setFieldErrors({});
    setServerError(null);
    setIsSubmitting(true);

    try {
      await login({ email: trimmedEmail, password });
      navigate(redirectTo, { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiClientError) {
        const mapped: { email?: string; password?: string } = {};
        for (const issue of err.details) {
          if (issue.path === 'email') mapped.email = issue.message;
          if (issue.path === 'password') mapped.password = issue.message;
        }
        if (Object.keys(mapped).length > 0) {
          setFieldErrors(mapped);
        }
        setServerError(err.message);
      } else {
        setServerError('Sign-in could not be completed right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthSectionThree
      eyebrow="Traveler Account"
      heading={isAuthenticated && user ? `Welcome back, ${user.fullName}` : 'Sign in'}
      subheading={
        isAuthenticated && user
          ? 'Your saved Odisha itineraries are ready in My Trips.'
          : 'Access your saved Odisha itineraries, edit trip preferences, duplicate plans, and print or export clean travel briefs.'
      }
      quote="Revisit your saved coastal circuits, temple routes, and INR budgets anytime—without starting your Odisha trip plan from scratch."
      authorName="Odisha Explorer AI"
      authorRole="Saved Trip Workspace"
      previewLabel="odisha-explorer.ai / my-trips"
      previewImageSrc="/src/assets/images/dest_chilika_lake_1795890489423.jpg"
      previewImageAlt="Calm sunrise boats gliding across Chilika Lake lagoon in Odisha"
      previewCaption="Chilika Lagoon & Coastal Odisha"
      previewLocation="Satapada · Puri · Konark · Gopalpur"
    >
      {isAuthenticated && user ? (
        <div className="space-y-5">
          <div className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/65 p-4 text-sm text-charcoal-muted">
            <p className="font-semibold text-charcoal">{user.fullName}</p>
            <p className="mt-0.5">
              {user.email}
              {user.homeCity ? ` · ${user.homeCity}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <LinkButton to="/my-trips" variant="primary" size="md">
              Open My Trips
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
            <LinkButton to="/plan-trip" variant="secondary" size="md">
              Plan a New Trip
            </LinkButton>
            <Button
              variant="text"
              size="md"
              onClick={() => {
                void logout();
              }}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
          className="space-y-4"
        >
          {navState?.notice && (
            <Alert tone="info" title="Sign in to continue">
              {navState.notice}
            </Alert>
          )}

          {serverError && (
            <Alert tone="error" title="Could not sign in">
              {serverError}
            </Alert>
          )}

          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-semibold text-charcoal-muted">
              Email address
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
                setServerError(null);
              }}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
              placeholder="you@example.com"
              className={`min-h-11 w-full rounded-[var(--radius-md)] border bg-surface px-3.5 text-sm text-charcoal placeholder:text-charcoal-muted/55 focus:border-forest focus:outline-none ${
                fieldErrors.email ? 'border-status-error' : 'border-border-strong'
              }`}
            />
            {fieldErrors.email && (
              <p id="login-email-error" className="text-xs font-medium text-status-error">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold text-charcoal-muted"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  setServerError(null);
                }}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                placeholder="Enter your password"
                className={`min-h-11 w-full rounded-[var(--radius-md)] border bg-surface pl-3.5 pr-11 text-sm text-charcoal placeholder:text-charcoal-muted/55 focus:border-forest focus:outline-none ${
                  fieldErrors.password ? 'border-status-error' : 'border-border-strong'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-1.5 inline-flex w-9 items-center justify-center rounded-[var(--radius-sm)] text-charcoal-muted hover:text-forest cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p id="login-password-error" className="text-xs font-medium text-status-error">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Signing in...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Sign In
                </>
              )}
            </Button>
          </div>

          <div className="space-y-3 border-t border-border-subtle pt-4 text-sm text-charcoal-muted">
            <p>
              New to Odisha Explorer AI?{' '}
              <Link
                to="/register"
                state={{ from: redirectTo }}
                className="font-semibold text-forest hover:text-terracotta-dark transition-colors"
              >
                Create a traveler account
              </Link>
            </p>
            <p className="text-xs leading-relaxed">
              Just browsing?{' '}
              <Link
                to="/destinations"
                className="inline-flex items-center gap-1 font-semibold text-forest hover:text-terracotta-dark transition-colors"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                Explore Odisha destinations without signing in
              </Link>
            </p>
          </div>
        </form>
      )}
    </AuthSectionThree>
  );
}
