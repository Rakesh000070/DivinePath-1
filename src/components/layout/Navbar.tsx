import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { LinkButton } from '@/src/components/ui/Button';
import { PageContainer } from '@/src/components/ui/Typography';
import { useTripDraft } from '@/src/lib/tripDraft';

const PRIMARY_NAV_LINKS = [
  { label: 'Destinations', to: '/destinations' },
  { label: 'Plan Trip', to: '/plan-trip' },
  { label: 'Budget', to: '/budget' },
  { label: 'My Trips', to: '/my-trips' },
  { label: 'About', to: '/about' },
];

const MOBILE_SECONDARY_LINKS = [
  { label: 'Contact', to: '/contact' },
  { label: 'Login', to: '/login' },
  { label: 'Register', to: '/register' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { count: tripDraftCount } = useTripDraft();
  const planTripLabel =
    tripDraftCount > 0 ? `Plan My Trip (${tripDraftCount})` : 'Plan My Trip';

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-ivory/95 backdrop-blur-sm">
      <PageContainer>
        <div className="flex h-16 items-center justify-between gap-8 sm:h-18">
          {/* Zone 1: Brand wordmark */}
          <Link
            to="/"
            className="font-display text-xl font-semibold tracking-tight text-forest whitespace-nowrap shrink-0 hover:text-forest-hover transition-colors"
          >
            Odisha Explorer AI
          </Link>

          {/* Zone 2: Primary desktop navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7"
          >
            {PRIMARY_NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    isActive
                      ? 'text-forest after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-terracotta'
                      : 'text-charcoal-muted hover:text-forest'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Single primary action (desktop) & mobile menu trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <LinkButton
              to="/plan-trip"
              variant="primary"
              size="sm"
              className="hidden lg:inline-flex"
            >
              {planTripLabel}
            </LinkButton>

            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-surface text-forest hover:bg-ivory-muted lg:hidden cursor-pointer"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </PageContainer>

      {/* Accessible mobile navigation panel */}
      {mobileOpen && (
        <div
          id="mobile-navigation-drawer"
          className="border-t border-border-subtle bg-surface lg:hidden"
        >
          <PageContainer className="py-5">
            <nav aria-label="Mobile navigation" className="space-y-5">
              <ul className="space-y-1">
                <li>
                  <NavLink
                    to="/"
                    end
                    className={({ isActive }) =>
                      `flex min-h-11 items-center rounded-[var(--radius-md)] px-3 text-base font-medium transition-colors ${
                        isActive
                          ? 'bg-ivory text-forest'
                          : 'text-charcoal hover:bg-ivory-muted'
                      }`
                    }
                  >
                    Home
                  </NavLink>
                </li>
                {PRIMARY_NAV_LINKS.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      className={({ isActive }) =>
                        `flex min-h-11 items-center rounded-[var(--radius-md)] px-3 text-base font-medium transition-colors ${
                          isActive
                            ? 'bg-ivory text-forest'
                            : 'text-charcoal hover:bg-ivory-muted'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>

              <div className="border-t border-border-subtle pt-4">
                <ul className="grid grid-cols-3 gap-2">
                  {MOBILE_SECONDARY_LINKS.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        className={({ isActive }) =>
                          `flex min-h-11 items-center justify-center rounded-[var(--radius-md)] border text-sm font-medium transition-colors ${
                            isActive
                              ? 'border-forest bg-ivory text-forest'
                              : 'border-border-subtle bg-ivory/60 text-charcoal-muted hover:text-forest'
                          }`
                        }
                      >
                        {item.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-1">
                <LinkButton to="/plan-trip" variant="primary" size="md" className="w-full">
                  {planTripLabel}
                </LinkButton>
              </div>
            </nav>
          </PageContainer>
        </div>
      )}
    </header>
  );
}
