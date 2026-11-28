import { useEffect, useState } from 'react';
import {
  CloudRain,
  CloudSun,
  Droplets,
  Info,
  RefreshCw,
  Thermometer,
  Umbrella,
  Wind,
} from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { Alert, Badge } from '@/src/components/ui/Feedback';
import {
  ExternalDataServiceError,
  fetchDestinationWeather,
} from '@/src/services/externalDataService';
import type { DestinationWeatherForecast } from '@/src/types/externalData';

export interface DestinationWeatherCardProps {
  slug: string;
  destinationName: string;
  seasonalGuidance?: string;
  days?: number;
  compact?: boolean;
}

function formatTimestamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });
}

function formatDayDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function DestinationWeatherCard({
  slug,
  destinationName,
  seasonalGuidance,
  days = 3,
  compact = false,
}: DestinationWeatherCardProps) {
  const [forecast, setForecast] = useState<DestinationWeatherForecast | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unconfigured' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setErrorMessage('');

    fetchDestinationWeather(slug, { days, signal: controller.signal })
      .then((data) => {
        setForecast(data);
        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (err instanceof ExternalDataServiceError) {
          if (err.code === 'WEATHER_UNCONFIGURED') {
            setForecast(null);
            setErrorMessage(err.message);
            setStatus('unconfigured');
            return;
          }
          setErrorMessage(err.message);
          setStatus('error');
          return;
        }
        setErrorMessage('Live weather data is temporarily unavailable.');
        setStatus('error');
      });

    return () => controller.abort();
  }, [slug, days, retryCount]);

  return (
    <section
      aria-labelledby={`weather-heading-${slug}`}
      className="space-y-4 rounded-[var(--radius-lg)] border border-border-subtle bg-surface p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5">
          <h3
            id={`weather-heading-${slug}`}
            className="flex items-center gap-2 font-display text-lg font-semibold text-charcoal sm:text-xl"
          >
            <CloudSun className="h-5 w-5 text-forest shrink-0" aria-hidden="true" />
            Live Weather Forecast · {destinationName}
          </h3>
          {forecast && (
            <p className="font-mono text-[11px] text-charcoal-muted tabular-nums">
              Observed {formatTimestamp(forecast.observationTime)} · Fetched{' '}
              {formatTimestamp(forecast.fetchedAt)} · {forecast.providerLabel}
            </p>
          )}
        </div>

        {status === 'ready' && (
          <Badge tone="forest">{forecast?.cached ? 'Cached (15m)' : 'Live Forecast'}</Badge>
        )}
        {status === 'unconfigured' && <Badge tone="neutral">Live Weather Unconfigured</Badge>}
      </div>

      {status === 'loading' && (
        <div
          role="status"
          aria-live="polite"
          className="animate-pulse space-y-3 rounded-[var(--radius-md)] border border-border-subtle bg-ivory/45 p-4"
        >
          <div className="h-5 w-44 rounded bg-ivory-muted" />
          <div className="grid grid-cols-3 gap-3">
            <div className="h-14 rounded bg-ivory-muted" />
            <div className="h-14 rounded bg-ivory-muted" />
            <div className="h-14 rounded bg-ivory-muted" />
          </div>
        </div>
      )}

      {status === 'unconfigured' && (
        <div className="space-y-3 rounded-[var(--radius-md)] border border-border-subtle bg-ivory/55 p-4">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
            <div className="space-y-1 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
              <p className="font-semibold text-charcoal">Live weather forecast is unavailable</p>
              <p>
                {errorMessage ||
                  'No server-side weather API key is configured, so no live temperatures or rain probabilities are shown or invented.'}
              </p>
              {seasonalGuidance && (
                <p className="pt-1 text-charcoal">
                  <span className="font-semibold">Seasonal planning context: </span>
                  {seasonalGuidance}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {status === 'error' && (
        <Alert tone="warning" title="Live weather temporarily unavailable">
          <div className="space-y-2.5">
            <p>{errorMessage}</p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setRetryCount((n) => n + 1)}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry weather lookup
            </Button>
          </div>
        </Alert>
      )}

      {status === 'ready' && forecast && (
        <div className="space-y-4">
          {/* Current Weather Metrics */}
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/50 p-3">
              <p className="flex items-center gap-1 text-xs font-semibold text-charcoal-muted">
                <Thermometer className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
                Current
              </p>
              <p className="mt-1 font-mono text-xl font-semibold text-charcoal tabular-nums">
                {forecast.current.temperatureC}°C
              </p>
              <p className="text-[11px] text-charcoal-muted">
                {forecast.current.conditionText} · Feels {forecast.current.feelsLikeC}°C
              </p>
            </div>

            <div className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/50 p-3">
              <p className="flex items-center gap-1 text-xs font-semibold text-charcoal-muted">
                <CloudRain className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                Rain Chance
              </p>
              <p className="mt-1 font-mono text-xl font-semibold text-charcoal tabular-nums">
                {forecast.current.precipitationProbabilityPercent}%
              </p>
              <p className="text-[11px] text-charcoal-muted">Precipitation probability</p>
            </div>

            <div className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/50 p-3">
              <p className="flex items-center gap-1 text-xs font-semibold text-charcoal-muted">
                <Droplets className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                Humidity
              </p>
              <p className="mt-1 font-mono text-xl font-semibold text-charcoal tabular-nums">
                {forecast.current.humidityPercent}%
              </p>
              <p className="text-[11px] text-charcoal-muted">
                {forecast.current.uvIndex !== null ? `UV Index ${forecast.current.uvIndex}` : 'Relative humidity'}
              </p>
            </div>

            <div className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/50 p-3">
              <p className="flex items-center gap-1 text-xs font-semibold text-charcoal-muted">
                <Wind className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                Wind
              </p>
              <p className="mt-1 font-mono text-xl font-semibold text-charcoal tabular-nums">
                {forecast.current.windKmh} km/h
              </p>
              <p className="text-[11px] text-charcoal-muted">Surface wind speed</p>
            </div>
          </div>

          {/* Multi-Day Outlook */}
          {forecast.daily.length > 0 && (
            <div className={`grid gap-2.5 ${compact ? 'sm:grid-cols-3' : 'sm:grid-cols-3'}`}>
              {forecast.daily.map((day) => (
                <div
                  key={day.date}
                  className="rounded-[var(--radius-sm)] border border-border-subtle bg-ivory/35 p-3 space-y-1"
                >
                  <p className="font-mono text-xs font-semibold text-forest">
                    {formatDayDate(day.date)}
                  </p>
                  <p className="text-xs font-medium text-charcoal">{day.conditionText}</p>
                  <p className="font-mono text-xs text-charcoal-muted tabular-nums">
                    {day.minTempC}°C – {day.maxTempC}°C · Rain {day.precipitationProbabilityPercent}%
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Weather-Aware Outdoor Activity Alternatives */}
          <div
            className={`rounded-[var(--radius-md)] border p-3.5 space-y-2 ${
              forecast.activityGuidance.severity === 'caution'
                ? 'border-terracotta/45 bg-terracotta/8'
                : forecast.activityGuidance.severity === 'advisory'
                  ? 'border-gold bg-ivory-muted/70'
                  : 'border-forest/25 bg-ivory/45'
            }`}
          >
            <p className="flex items-center gap-2 text-sm font-semibold text-charcoal">
              <Umbrella className="h-4 w-4 text-terracotta-dark shrink-0" aria-hidden="true" />
              {forecast.activityGuidance.headline}
            </p>
            {forecast.activityGuidance.reasons.length > 0 && (
              <p className="text-xs text-charcoal-muted">
                {forecast.activityGuidance.reasons.join(' ')}
              </p>
            )}
            <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-charcoal-muted">
              {forecast.activityGuidance.suggestions.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>

          {/* Explicit Forecast Limitations */}
          <details className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/30 p-3 text-xs text-charcoal-muted">
            <summary className="cursor-pointer font-semibold text-forest">
              Forecast limitations &amp; non-live travel data notice
            </summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed">
              {forecast.limitations.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </details>
        </div>
      )}
    </section>
  );
}
