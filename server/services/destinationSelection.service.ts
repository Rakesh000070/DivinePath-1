import { DESTINATION_SLUG_ALIASES } from '../data/seedDestinationsData.ts';
import type { GenerateItineraryBody } from '../validators/generateItinerary.validator.ts';
import type {
  DestinationDataSource,
  DestinationService,
  PublicDestination,
} from './destination.service.ts';

export type GeoClusterId =
  | 'coastal-golden-triangle'
  | 'southern-eastern-ghats'
  | 'northern-forest-belt'
  | 'western-river-belt';

export interface GeoClusterSummary {
  id: GeoClusterId;
  label: string;
  destinationSlugs: string[];
}

export interface DestinationSelectionResult {
  eligibleDestinations: PublicDestination[];
  primaryRegionClusters: GeoClusterSummary[];
  effectiveDurationDays: number;
  maxRecommendedStops: number;
  constraintWarnings: string[];
  dataSource: DestinationDataSource;
}

const REGION_TO_CLUSTER: Record<string, { id: GeoClusterId; label: string }> = {
  'coastal-odisha': {
    id: 'coastal-golden-triangle',
    label: 'Coastal Odisha & Golden Triangle (Bhubaneswar–Puri–Konark–Chilika–Cuttack–Gopalpur)',
  },
  'central-odisha': {
    id: 'coastal-golden-triangle',
    label: 'Coastal Odisha & Golden Triangle (Bhubaneswar–Puri–Konark–Chilika–Cuttack–Gopalpur)',
  },
  'southern-odisha': {
    id: 'southern-eastern-ghats',
    label: 'Southern Odisha & Eastern Ghats Highlands (Daringbadi–Koraput)',
  },
  'northern-odisha': {
    id: 'northern-forest-belt',
    label: 'Northern Odisha Forest Belt (Similipal)',
  },
  'western-odisha': {
    id: 'western-river-belt',
    label: 'Western Odisha River & Dam Corridor (Hirakud)',
  },
};

const INTEREST_CATEGORY_MATCHES: Record<string, string[]> = {
  'temples-pilgrimage': ['temples-pilgrimage', 'heritage-architecture'],
  beaches: ['beaches-coast'],
  'nature-waterfalls': ['hills-nature', 'wildlife-lakes'],
  wildlife: ['wildlife-lakes'],
  'historical-places': ['heritage-architecture', 'caves-history'],
  'local-food': ['temples-pilgrimage', 'heritage-architecture', 'beaches-coast'],
  'culture-festivals': ['temples-pilgrimage', 'heritage-architecture', 'hills-nature'],
  adventure: ['hills-nature', 'wildlife-lakes', 'caves-history'],
  shopping: ['heritage-architecture', 'temples-pilgrimage'],
  'family-friendly': ['beaches-coast', 'temples-pilgrimage', 'wildlife-lakes', 'caves-history'],
  'lesser-known': ['hills-nature', 'caves-history', 'beaches-coast'],
};

const ODISHA_HUB_CITIES = new Set([
  'bhubaneswar',
  'cuttack',
  'puri',
  'konark',
  'berhampur',
  'brahmapur',
  'rourkela',
  'sambalpur',
  'balasore',
  'baripada',
  'koraput',
  'jeypore',
  'jharsuguda',
  'angul',
  'paradeep',
  'paradip',
]);

export function isOdishaOriginCity(city: string): boolean {
  const normalized = city.trim().toLowerCase();
  for (const hub of ODISHA_HUB_CITIES) {
    if (normalized.includes(hub)) return true;
  }
  return normalized.includes('odisha') || normalized.includes('orissa');
}

export function resolveEffectiveDurationDays(input: GenerateItineraryBody): number {
  if (input.timingMode === 'dates' && input.startDate && input.endDate) {
    const start = new Date(`${input.startDate}T00:00:00.000Z`).getTime();
    const end = new Date(`${input.endDate}T00:00:00.000Z`).getTime();
    const diff = Math.round((end - start) / 86400000) + 1;
    if (Number.isFinite(diff) && diff >= 1 && diff <= 21) {
      return diff;
    }
  }
  return input.durationDays;
}

function getClusterForDestination(dest: PublicDestination): { id: GeoClusterId; label: string } {
  return (
    REGION_TO_CLUSTER[dest.regionSlug] ?? {
      id: 'coastal-golden-triangle',
      label: dest.region,
    }
  );
}

function computeMaxRecommendedStops(
  durationDays: number,
  pace: GenerateItineraryBody['style']['travelPace'],
): number {
  if (durationDays === 1) return pace === 'packed' ? 2 : 1;
  const divisor = pace === 'relaxed' ? 1.8 : pace === 'packed' ? 0.9 : 1.25;
  return Math.max(1, Math.min(8, Math.round(durationDays / divisor)));
}

function scoreDestinationCandidate(
  dest: PublicDestination,
  input: GenerateItineraryBody,
  anchorClusterIds: Set<GeoClusterId>,
  anchorNearbySlugs: Set<string>,
): number {
  let score = dest.featured ? 3 : 1;

  for (const interest of input.style.interests) {
    const matchedCategories = INTEREST_CATEGORY_MATCHES[interest] ?? [];
    if (matchedCategories.includes(dest.category)) {
      score += 4;
    }
    if (interest === 'lesser-known' && !dest.featured) {
      score += 3;
    }
  }

  // Prefer geographically clustered destinations to avoid excessive highway transfers
  const cluster = getClusterForDestination(dest);
  if (anchorClusterIds.size > 0) {
    if (anchorClusterIds.has(cluster.id)) {
      score += 6;
    } else {
      score -= 4;
    }
  }

  if (anchorNearbySlugs.has(dest.slug)) {
    score += 5;
  }

  if (input.budget.accommodationTier === 'budget' && dest.budgetTier === 'budget-friendly') {
    score += 2;
  }

  return score;
}

export async function selectEligibleDestinations(
  input: GenerateItineraryBody,
  destinationService: DestinationService,
): Promise<DestinationSelectionResult> {
  const effectiveDurationDays = resolveEffectiveDurationDays(input);
  const maxRecommendedStops = computeMaxRecommendedStops(
    effectiveDurationDays,
    input.style.travelPace,
  );
  const constraintWarnings: string[] = [];

  const catalog = await destinationService.list({
    category: 'all',
    region: 'all',
    budget: 'all',
    sort: 'featured',
    page: 1,
    limit: 50,
  });

  const bySlug = new Map<string, PublicDestination>();
  for (const dest of catalog.items) {
    bySlug.set(dest.slug, dest);
  }

  // 1. Preserve explicitly requested valid destinations first
  const selected: PublicDestination[] = [];
  const selectedSet = new Set<string>();

  for (const rawSlug of input.destinationSlugs) {
    const canonical = DESTINATION_SLUG_ALIASES[rawSlug] ?? rawSlug;
    const found = bySlug.get(canonical);
    if (!found) {
      constraintWarnings.push(
        `Destination "${rawSlug}" is not in the verified Odisha destination catalog and was excluded from automated routing.`,
      );
      continue;
    }
    if (!selectedSet.has(found.slug)) {
      selected.push(found);
      selectedSet.add(found.slug);
    }
  }

  const anchorClusterIds = new Set<GeoClusterId>(
    selected.map((dest) => getClusterForDestination(dest).id),
  );
  const anchorNearbySlugs = new Set<string>(selected.flatMap((dest) => dest.nearbySlugs));

  // 2. If user selected fewer stops than recommended (or only entered custom notes), rank nearby/matching additions
  const targetCandidateCount = Math.max(selected.length, Math.min(maxRecommendedStops, 6));

  if (selected.length < targetCandidateCount) {
    const remaining = catalog.items
      .filter((dest) => !selectedSet.has(dest.slug))
      .map((dest) => ({
        dest,
        score: scoreDestinationCandidate(dest, input, anchorClusterIds, anchorNearbySlugs),
      }))
      .sort((a, b) => b.score - a.score || a.dest.name.localeCompare(b.dest.name));

    for (const entry of remaining) {
      if (selected.length >= targetCandidateCount) break;
      // Avoid dragging in far-off regions automatically for short trips (< 6 days)
      const cluster = getClusterForDestination(entry.dest);
      if (
        effectiveDurationDays < 6 &&
        anchorClusterIds.size > 0 &&
        !anchorClusterIds.has(cluster.id)
      ) {
        continue;
      }
      selected.push(entry.dest);
      selectedSet.add(entry.dest.slug);
      anchorClusterIds.add(cluster.id);
    }
  }

  // Safety net: ensure at least Bhubaneswar/Puri if catalog had items
  if (selected.length === 0 && catalog.items.length > 0) {
    selected.push(...catalog.items.slice(0, Math.min(2, catalog.items.length)));
  }

  // 3. Group stops by geographical cluster so days follow a coherent geographic corridor
  const clusterMap = new Map<GeoClusterId, GeoClusterSummary>();
  for (const dest of selected) {
    const cluster = getClusterForDestination(dest);
    const existing = clusterMap.get(cluster.id);
    if (existing) {
      existing.destinationSlugs.push(dest.slug);
    } else {
      clusterMap.set(cluster.id, {
        id: cluster.id,
        label: cluster.label,
        destinationSlugs: [dest.slug],
      });
    }
  }

  const primaryRegionClusters = Array.from(clusterMap.values());

  // Reorder selected destinations by cluster order to minimize backtracking
  const orderedSlugs = primaryRegionClusters.flatMap((cluster) => cluster.destinationSlugs);
  const eligibleDestinations = orderedSlugs
    .map((slug) => bySlug.get(slug))
    .filter((dest): dest is PublicDestination => Boolean(dest));

  // 4. Hard-constraint geographical & pacing warnings (transparent, never silently changing user constraints)
  if (selected.length > maxRecommendedStops) {
    constraintWarnings.push(
      `You selected ${selected.length} destinations for a ${effectiveDurationDays}-day ${input.style.travelPace} trip (recommended pace is up to ${maxRecommendedStops} stops). Expect longer road transfers between sights.`,
    );
  }

  if (primaryRegionClusters.length >= 2 && effectiveDurationDays <= 4) {
    constraintWarnings.push(
      `Selected stops span ${primaryRegionClusters.length} distinct Odisha regions within ${effectiveDurationDays} days. Inter-region road or rail transfers can take 5–8+ hours each way.`,
    );
  }

  if (
    clusterMap.has('northern-forest-belt') &&
    clusterMap.has('southern-eastern-ghats') &&
    effectiveDurationDays < 8
  ) {
    constraintWarnings.push(
      'Combining Northern Odisha (Similipal) with Southern Eastern Ghats (Daringbadi/Koraput) covers over 550 km across the state; consider 8+ days or focusing on one corridor.',
    );
  }

  return {
    eligibleDestinations,
    primaryRegionClusters,
    effectiveDurationDays,
    maxRecommendedStops,
    constraintWarnings,
    dataSource: catalog.meta.dataSource,
  };
}
