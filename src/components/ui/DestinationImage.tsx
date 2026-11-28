import { useState } from 'react';
import { Compass } from 'lucide-react';

export interface DestinationImageProps {
  src?: string;
  alt: string;
  fallbackTitle: string;
  fallbackSubtitle?: string;
  aspectClass?: string;
  className?: string;
  priority?: boolean;
}

export function DestinationImage({
  src,
  alt,
  fallbackTitle,
  fallbackSubtitle = 'Odisha Travel Archive',
  aspectClass = 'aspect-[4/3]',
  className = '',
  priority = false,
}: DestinationImageProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const showFallback = !src || hasError;

  return (
    <div
      className={`relative overflow-hidden bg-forest text-ivory ${aspectClass} ${className}`.trim()}
    >
      {showFallback ? (
        <div
          role="img"
          aria-label={alt}
          className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-forest via-forest-soft to-forest-hover p-6"
        >
          <div className="flex items-center justify-between text-gold-soft/90">
            <Compass className="h-5 w-5" aria-hidden="true" />
            <span className="font-mono text-xs tracking-wide">{fallbackSubtitle}</span>
          </div>
          <div className="space-y-1.5 border-t border-gold/30 pt-4">
            <p className="font-display text-xl font-semibold text-ivory leading-snug">
              {fallbackTitle}
            </p>
            <p className="text-xs text-ivory/80">
              Visual photography preview currently unavailable
            </p>
          </div>
        </div>
      ) : (
        <>
          {!isLoaded && (
            <div
              aria-hidden="true"
              className="absolute inset-0 animate-pulse bg-ivory-muted"
            />
          )}
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            onLoad={() => setIsLoaded(true)}
            onError={() => setHasError(true)}
            className={`h-full w-full object-cover transition-opacity duration-300 ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      )}
    </div>
  );
}
