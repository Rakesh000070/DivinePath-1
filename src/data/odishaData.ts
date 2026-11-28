import {
  BUDGET_TIERS,
  ODISHA_REGIONS,
  TEMPORARY_DESTINATIONS,
} from '@/src/data/temporaryDestinations';
import type {
  BudgetTierSlug,
  Destination,
  OdishaRegionSlug,
  TourismCategorySlug,
} from '@/src/types/destination';

export type {
  BudgetTierSlug,
  Destination,
  OdishaRegionSlug,
  TourismCategorySlug,
};

export { BUDGET_TIERS, ODISHA_REGIONS };

export interface TourismCategory {
  slug: TourismCategorySlug;
  name: string;
  shortLabel: string;
  description: string;
  editorialNote: string;
}

export interface HowItWorksStep {
  number: string;
  title: string;
  description: string;
  phaseNote?: string;
}

export interface InspirationStory {
  id: string;
  kicker: string;
  title: string;
  excerpt: string;
  ctaLabel: string;
  ctaTo: string;
  image?: string;
  imageAlt?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  statusLabel?: string;
}

export const HERO_MEDIA = {
  image: '/src/assets/images/hero_konark_odisha_1795890487400.jpg',
  alt: 'Carved sandstone chariot wheel and temple silhouette of Konark Sun Temple in Odisha framed by palm trees at golden sunrise',
};

export const TOURISM_CATEGORIES: TourismCategory[] = [
  {
    slug: 'temples-pilgrimage',
    name: 'Temples and pilgrimage',
    shortLabel: 'Temples & Pilgrimage',
    description:
      'Sacred kshetras and living temple traditions centered around Puri and Bhubaneswar.',
    editorialNote: 'Coastal & Central',
  },
  {
    slug: 'heritage-architecture',
    name: 'Heritage and architecture',
    shortLabel: 'Heritage & Architecture',
    description:
      'Kalinga sandstone shrines, rock-cut caves, stupas, and historic monuments.',
    editorialNote: 'Kalinga Stone Craft',
  },
  {
    slug: 'beaches-coastlines',
    name: 'Beaches and coastlines',
    shortLabel: 'Beaches & Coastlines',
    description:
      'Wide Bay of Bengal shorelines and scenic coastal drives from Puri to Gopalpur.',
    editorialNote: 'Bay of Bengal',
  },
  {
    slug: 'wildlife-nature',
    name: 'Wildlife and nature',
    shortLabel: 'Wildlife & Nature',
    description:
      'Chilika’s brackish wetlands, mangrove deltas, and dense biosphere forests.',
    editorialNote: 'Lagoons & Forests',
  },
  {
    slug: 'waterfalls-hills',
    name: 'Waterfalls and hill destinations',
    shortLabel: 'Waterfalls & Hills',
    description:
      'Misty Eastern Ghats plateaus, pine valleys, coffee groves, and forest cascades.',
    editorialNote: 'Eastern Ghats',
  },
  {
    slug: 'arts-crafts-culture',
    name: 'Arts, crafts, and local culture',
    shortLabel: 'Arts, Crafts & Culture',
    description:
      'Tarakasi silver filigree, tribal heritage, Pattachitra villages, and Odia cuisine.',
    editorialNote: 'Living Craft',
  },
];

/** Re-export temporary Phase 3 dataset for Homepage featured cards without duplication. */
export const DESTINATIONS: Destination[] = TEMPORARY_DESTINATIONS;

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    number: '01',
    title: 'Tell us your travel preferences',
    description:
      'Set your trip length, starting hub, pace, and interests—from temple heritage and coastlines to forests and crafts.',
  },
  {
    number: '02',
    title: 'Explore destinations and plan your journey',
    description:
      'Browse curated Odisha regions, shortlist stops with Add to My Trip, and group nearby hubs into realistic routes.',
  },
  {
    number: '03',
    title: 'Review your itinerary and estimated budget',
    description:
      'Organize your day-by-day route alongside clear cost estimates before you travel.',
  },
];

export const TRAVEL_INSPIRATION: InspirationStory[] = [
  {
    id: 'golden-triangle-stone',
    kicker: 'Heritage & Architecture',
    title: 'A millennium of Kalinga stone craft from Bhubaneswar to Konark',
    excerpt:
      'Move from Old Town’s intimate Mukteswara arch to the sculpted chariot wheels of Konark along Odisha’s Golden Triangle.',
    ctaLabel: 'Explore Konark',
    ctaTo: '/destinations/konark',
    image: '/src/assets/images/dest_bhubaneswar_temple_1795890488999.jpg',
    imageAlt: 'Carved sandstone Kalinga temples in Bhubaneswar glowing in late afternoon sun',
  },
  {
    id: 'winter-wetlands-highlands',
    kicker: 'Nature & Seasons',
    title: 'Winter in Odisha: Chilika’s lagoons and Daringbadi’s pine ridges',
    excerpt:
      'Pair migratory birdwatching across Chilika’s calm marshes with cool, misty mornings in Kandhamal’s Eastern Ghats.',
    ctaLabel: 'Browse wildlife & nature',
    ctaTo: '/destinations?category=wildlife-nature',
    image: '/src/assets/images/dest_chilika_lake_1795890489423.jpg',
    imageAlt: 'Serene winter sunrise over Chilika Lake with a wooden boat and birds in flight',
  },
  {
    id: 'living-crafts-cuisine',
    kicker: 'Culture & Odia Food',
    title: 'Tarakasi filigree in Cuttack, tribal museums in Koraput, and Odia kitchens',
    excerpt:
      'Explore artisan quarters, handloom ikat markets, and regional staples like Dalma, Dahibara Aloodum, and Chhena Poda.',
    ctaLabel: 'Discover arts & culture',
    ctaTo: '/destinations?category=arts-crafts-culture',
  },
  {
    id: 'thoughtful-planning',
    kicker: 'Smart Planning',
    title: 'Realistic Odisha routes without rushing across distant districts',
    excerpt:
      'Group nearby coastal, wetland, western, or highland hubs to keep travel days relaxed and trip budgets predictable.',
    ctaLabel: 'Open Trip Planner',
    ctaTo: '/plan-trip',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'explore-odisha',
    question: 'What can I explore in Odisha?',
    answer:
      'Odisha offers remarkable diversity within one state: ancient Kalinga temples in Bhubaneswar, Puri, and Konark; Buddhist and Jain rock heritage at Dhauli and Udayagiri–Khandagiri; Gopalpur’s quiet coast; Chilika’s wetlands; Similipal’s forests; Hirakud Dam; and cool Eastern Ghats highlands in Daringbadi and Koraput.',
  },
  {
    id: 'start-planning',
    question: 'How do I start planning a trip?',
    answer:
      'Browse the Explore Destinations directory, filter by region, category, or budget style, and click "Add to My Trip" on any place to carry your shortlist directly into the Trip Planner page. Automated AI itinerary generation will be added in a future phase.',
    statusLabel: 'AI itinerary generation coming in a later phase',
  },
  {
    id: 'budget-planning',
    question: 'Can I plan according to my budget?',
    answer:
      'You can filter destinations by qualitative budget style (Budget-friendly, Mid-range, or Comfort & resort) today. The interactive Budget Calculator will be activated in an upcoming phase to build itemized planning estimates.',
    statusLabel: 'Interactive budget calculator coming in a later phase',
  },
  {
    id: 'save-plans',
    question: 'Can I save my travel plans?',
    answer:
      'Your selected destinations stay in your browser session’s trip draft as you browse. Permanent cloud saving and cross-device accounts will arrive in a later phase once authentication and database storage are enabled.',
    statusLabel: 'Accounts & database persistence coming in a later phase',
  },
  {
    id: 'estimates-vs-live',
    question: 'Are travel costs estimates or live prices?',
    answer:
      'All budget tiers shown today—and future budget calculator totals—are planning guidance only, never live hotel tariffs, ticket fares, or guaranteed opening hours. Always verify current schedules and official fees before travelling.',
  },
];

export function getCategoryBySlug(slug: string | null): TourismCategory | undefined {
  if (!slug) return undefined;
  return TOURISM_CATEGORIES.find((category) => category.slug === slug);
}

export function getRegionBySlug(slug: string | null): { slug: OdishaRegionSlug; label: string } | undefined {
  if (!slug) return undefined;
  return ODISHA_REGIONS.find((region) => region.slug === slug);
}

export function getBudgetTierBySlug(
  slug: string | null,
): { slug: BudgetTierSlug; label: string; description: string } | undefined {
  if (!slug) return undefined;
  return BUDGET_TIERS.find((tier) => tier.slug === slug);
}
