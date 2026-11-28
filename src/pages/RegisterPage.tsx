import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2, LogOut, MapPin, UserPlus } from 'lucide-react';
import AuthSectionThree from '@/components/ui/auth-section-3';
import { Button, LinkButton } from '@/src/components/ui/Button';
import { Alert } from '@/src/components/ui/Feedback';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { useAuth } from '@/src/lib/authContext';
import { ApiClientError } from '@/src/types/auth';

interface LocationState {
  from?: string;
}

interface RegisterFieldErrors {
  fullName?: string;
  email?: string;
  homeCity?: string;
  password?: string;
  confirmPassword?: string;
}

function getSafeRedirectTarget(raw: unknown): string {
  if (typeof raw !== 'string') return '/my-trips';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/my-trips';
  if (trimmed === '/login' || trimmed === '/register') return '/my-trips';
  return trimmed;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterPage() {
  useDocumentTitle('Create Account');
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, register, logout } = useAuth();

  const navState = (location.state as LocationState | null) ?? null;
  const redirectTo = getSafeRedirectTarget(navState?.from);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [homeCity, setHomeCity] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedCity = homeCity.trim();
    const nextErrors: RegisterFieldErrors = {};

    if (trimmedName.length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters.';
    } else if (trimmedName.length > 80) {
      nextErrors.fullName = 'Full name must be 80 characters or fewer.';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Enter your email address.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (trimmedCity.length > 80) {
      nextErrors.homeCity = 'Home city must be 80 characters or fewer.';
    }

    if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters long.';
    } else if (password.length > 128) {
      nextErrors.password = 'Password must be 128 characters or fewer.';
    } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      nextErrors.password = 'Password must include at least one letter and one number.';
    }

    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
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
      await register({
        fullName: trimmedName,
        email: trimmedEmail,
        password,
        homeCity: trimmedCity || undefined,
      });
      navigate(redirectTo, { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiClientError) {
        const mapped: RegisterFieldErrors = {};
        for (const issue of err.details) {
          if (issue.path === 'fullName') mapped.fullName = issue.message;
          if (issue.path === 'email') mapped.email = issue.message;
          if (issue.path === 'homeCity') mapped.homeCity = issue.message;
          if (issue.path === 'password') mapped.password = issue.message;
        }
        if (Object.keys(mapped).length > 0) {
          setFieldErrors(mapped);
        }
        setServerError(err.message);
      } else {
        setServerError('Registration could not be completed right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthSectionThree
      eyebrow="Traveler Account"
      heading={isAuthenticated && user ? `Signed in as ${user.fullName}` : 'Create an account'}
      subheading={
        isAuthenticated && user
          ? 'Manage your saved Odisha itineraries in My Trips.'
          : 'Save custom Odisha travel plans, organize multiple trips, edit preferences anytime, and export or print itinerary briefs.'
      }
      quote="Organize heritage circuits from Konark and Puri to Similipal and Daringbadi with transparent INR budgets and private saved plans."
      authorName="Odisha Explorer AI"
      authorRole="Smart Odisha Travel Planner"
      previewLabel="odisha-explorer.ai / plan-trip"
      previewImageSrc="/src/assets/images/hero_konark_odisha_1795890487400.jpg"
      previewImageAlt="Golden light over Konark Sun Temple sandstone architecture in Odisha"
      previewCaption="Golden Triangle & Heritage Odisha"
      previewLocation="Konark · Puri · Bhubaneswar · Dhauli"
    >
      {isAuthenticated && user ? (
        <div className="space-y-5">
          <div className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/65 p-4 text-sm text-charcoal-muted">
            <p className="font-semibold text-charcoal">{user.fullName}</p>
            <p className="mt-0.5">{user.email}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <LinkButton to="/my-trips" variant="primary" size="md">
              Go to My Trips
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
          {serverError && (
            <Alert tone="error" title="Could not create account">
              {serverError}
            </Alert>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="register-name"
                className="block text-xs font-semibold text-charcoal-muted"
              >
                Full name
              </label>
              <input
                id="register-name"
                name="fullName"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                  setServerError(null);
                }}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={fieldErrors.fullName ? 'register-name-error' : undefined}
                placeholder="Ananya Mohanty"
                className={`min-h-11 w-full rounded-[var(--radius-md)] border bg-surface px-3.5 text-sm text-charcoal placeholder:text-charcoal-muted/55 focus:border-forest focus:outline-none ${
                  fieldErrors.fullName ? 'border-status-error' : 'border-border-strong'
                }`}
              />
              {fieldErrors.fullName && (
                <p id="register-name-error" className="text-xs font-medium text-status-error">
                  {fieldErrors.fullName}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="register-city"
                className="block text-xs font-semibold text-charcoal-muted"
              >
                Home city <span className="font-normal">(optional)</span>
              </label>
              <input
                id="register-city"
                name="homeCity"
                type="text"
                autoComplete="address-level2"
                value={homeCity}
                onChange={(event) => {
                  setHomeCity(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, homeCity: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.homeCity)}
                aria-describedby={fieldErrors.homeCity ? 'register-city-error' : undefined}
                placeholder="Bhubaneswar, Kolkata..."
                className={`min-h-11 w-full rounded-[var(--radius-md)] border bg-surface px-3.5 text-sm text-charcoal placeholder:text-charcoal-muted/55 focus:border-forest focus:outline-none ${
                  fieldErrors.homeCity ? 'border-status-error' : 'border-border-strong'
                }`}
              />
              {fieldErrors.homeCity && (
                <p id="register-city-error" className="text-xs font-medium text-status-error">
                  {fieldErrors.homeCity}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-email"
              className="block text-xs font-semibold text-charcoal-muted"
            >
              Email address
            </label>
            <input
              id="register-email"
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
              aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
              placeholder="you@example.com"
              className={`min-h-11 w-full rounded-[var(--radius-md)] border bg-surface px-3.5 text-sm text-charcoal placeholder:text-charcoal-muted/55 focus:border-forest focus:outline-none ${
                fieldErrors.email ? 'border-status-error' : 'border-border-strong'
              }`}
            />
            {fieldErrors.email && (
              <p id="register-email-error" className="text-xs font-medium text-status-error">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="register-password"
                className="block text-xs font-semibold text-charcoal-muted"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    setServerError(null);
                  }}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={
                    fieldErrors.password
                      ? 'register-password-hint register-password-error'
                      : 'register-password-hint'
                  }
                  placeholder="8+ chars, letters & numbers"
                  className={`min-h-11 w-full rounded-[var(--radius-md)] border bg-surface pl-3.5 pr-10 text-sm text-charcoal placeholder:text-charcoal-muted/55 focus:border-forest focus:outline-none ${
                    fieldErrors.password ? 'border-status-error' : 'border-border-strong'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-1 inline-flex w-9 items-center justify-center rounded-[var(--radius-sm)] text-charcoal-muted hover:text-forest cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="register-password-error" className="text-xs font-medium text-status-error">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="register-confirm-password"
                className="block text-xs font-semibold text-charcoal-muted"
              >
                Confirm password
              </label>
              <input
                id="register-confirm-password"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={
                  fieldErrors.confirmPassword ? 'register-confirm-error' : undefined
                }
                placeholder="Re-enter password"
                className={`min-h-11 w-full rounded-[var(--radius-md)] border bg-surface px-3.5 text-sm text-charcoal placeholder:text-charcoal-muted/55 focus:border-forest focus:outline-none ${
                  fieldErrors.confirmPassword ? 'border-status-error' : 'border-border-strong'
                }`}
              />
              {fieldErrors.confirmPassword && (
                <p id="register-confirm-error" className="text-xs font-medium text-status-error">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>
          </div>

          <p id="register-password-hint" className="text-xs text-charcoal-muted">
            Use at least 8 characters with at least one letter and one number.
          </p>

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
                  Creating account...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  Create Account
                </>
              )}
            </Button>
          </div>

          <div className="space-y-3 border-t border-border-subtle pt-4 text-sm text-charcoal-muted">
            <p>
              Already have an account?{' '}
              <Link
                to="/login"
                state={{ from: redirectTo }}
                className="font-semibold text-forest hover:text-terracotta-dark transition-colors"
              >
                Sign in instead
              </Link>
            </p>
            <p className="text-xs leading-relaxed">
              No account required to explore.{' '}
              <Link
                to="/destinations"
                className="inline-flex items-center gap-1 font-semibold text-forest hover:text-terracotta-dark transition-colors"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                Browse Odisha destinations
              </Link>
            </p>
          </div>
        </form>
      )}
    </AuthSectionThree>
  );
}
