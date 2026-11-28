import { useCallback, useEffect, useState } from 'react';
import { getDestinationBySlugSync } from '@/src/services/destinationService';
import type { Destination } from '@/src/types/destination';

const STORAGE_KEY = 'odisha_explorer_trip_draft_slugs';
const CHANGE_EVENT = 'odisha-explorer-trip-draft-change';

function readDraftSlugs(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (slug): slug is string =>
        typeof slug === 'string' && Boolean(getDestinationBySlugSync(slug)),
    );
  } catch {
    return [];
  }
}

function writeDraftSlugs(slugs: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slugs));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export function addDestinationToTripDraft(slug: string): string[] {
  const destination = getDestinationBySlugSync(slug);
  if (!destination) return readDraftSlugs();

  const current = readDraftSlugs();
  if (current.includes(destination.slug)) return current;

  const updated = [...current, destination.slug];
  writeDraftSlugs(updated);
  return updated;
}

export function removeDestinationFromTripDraft(slug: string): string[] {
  const current = readDraftSlugs();
  const updated = current.filter((item) => item !== slug);
  writeDraftSlugs(updated);
  return updated;
}

export function clearTripDraft(): void {
  writeDraftSlugs([]);
}

export function useTripDraft() {
  const [slugs, setSlugs] = useState<string[]>(() => readDraftSlugs());

  useEffect(() => {
    function sync() {
      setSlugs(readDraftSlugs());
    }

    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const addDestination = useCallback((slug: string) => {
    setSlugs(addDestinationToTripDraft(slug));
  }, []);

  const removeDestination = useCallback((slug: string) => {
    setSlugs(removeDestinationFromTripDraft(slug));
  }, []);

  const toggleDestination = useCallback((slug: string) => {
    const current = readDraftSlugs();
    if (current.includes(slug)) {
      setSlugs(removeDestinationFromTripDraft(slug));
      return false;
    }
    setSlugs(addDestinationToTripDraft(slug));
    return true;
  }, []);

  const clearAll = useCallback(() => {
    clearTripDraft();
    setSlugs([]);
  }, []);

  const destinations: Destination[] = slugs
    .map((slug) => getDestinationBySlugSync(slug))
    .filter((item): item is Destination => Boolean(item));

  const isInDraft = useCallback((slug: string) => slugs.includes(slug), [slugs]);

  return {
    slugs,
    destinations,
    count: destinations.length,
    isInDraft,
    addDestination,
    removeDestination,
    toggleDestination,
    clearAll,
  };
}
