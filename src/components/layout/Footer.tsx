import { Link } from 'react-router-dom';
import { PageContainer } from '@/src/components/ui/Typography';

const EXPLORE_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Explore Destinations', to: '/destinations' },
  { label: 'Temples & Pilgrimage', to: '/destinations?category=temples-pilgrimage' },
  { label: 'Beaches & Coastlines', to: '/destinations?category=beaches-coastlines' },
  { label: 'Wildlife & Nature', to: '/destinations?category=wildlife-nature' },
];

const PLANNING_LINKS = [
  { label: 'Plan My Trip', to: '/plan-trip' },
  { label: 'Budget Calculator', to: '/budget' },
  { label: 'My Trips', to: '/my-trips' },
];

const ACCOUNT_AND_INFO_LINKS = [
  { label: 'About Odisha Explorer AI', to: '/about' },
  { label: 'Contact', to: '/contact' },
  { label: 'Login', to: '/login' },
  { label: 'Register', to: '/register' },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-forest text-ivory">
      <PageContainer className="py-9 sm:py-10">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <Link
              to="/"
              className="inline-block font-display text-xl font-semibold tracking-tight text-ivory hover:text-gold-soft transition-colors"
            >
              Odisha Explorer AI
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-ivory/80">
              Smart Odisha Travel Planner for Kalinga heritage, Bay of Bengal coastlines,
              wetlands, forests, and highland journeys.
            </p>
            <p className="text-xs text-gold-soft/90">
              Curated Odisha guides · Deterministic INR budgets · Maps &amp; Weather
            </p>
          </div>

          <div className="space-y-2.5 lg:col-span-3">
            <h2 className="font-sans text-xs font-semibold tracking-wide text-gold">
              Explore Odisha
            </h2>
            <ul className="space-y-2 text-sm">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-ivory/80 transition-colors hover:text-surface"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5 lg:col-span-2">
            <h2 className="font-sans text-xs font-semibold tracking-wide text-gold">Trip Tools</h2>
            <ul className="space-y-2 text-sm">
              {PLANNING_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-ivory/80 transition-colors hover:text-surface"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5 lg:col-span-2">
            <h2 className="font-sans text-xs font-semibold tracking-wide text-gold">Platform</h2>
            <ul className="space-y-2 text-sm">
              {ACCOUNT_AND_INFO_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-ivory/80 transition-colors hover:text-surface"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-2 border-t border-ivory/15 pt-5 text-xs text-ivory/75 sm:flex-row sm:items-center">
          <p>© {year} Odisha Explorer AI. Smart Odisha Travel Planner.</p>
          <p>
            Editorial travel guidance only; verify local schedules and entry rules before travel.
          </p>
        </div>
      </PageContainer>
    </footer>
  );
}
