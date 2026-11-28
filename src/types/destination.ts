export type TourismCategorySlug =
  | 'temples-pilgrimage'
  | 'heritage-architecture'
  | 'beaches-coastlines'
  | 'wildlife-nature'
  | 'waterfalls-hills'
  | 'arts-crafts-culture';

export type OdishaRegionSlug =
  | 'coastal-odisha'
  | 'central-odisha'
  | 'northern-odisha'
  | 'western-odisha'
  | 'southern-coast'
  | 'southern-highlands';

export type BudgetTierSlug = 'budget-friendly' | 'mid-range' | 'comfort-resort';

export type DestinationSortOption =
  | 'featured'
  | 'name-asc'
  | 'name-desc'
  | 'duration-short'
  | 'duration-long';

export interface DestinationAttraction {
  name: string;
  summary: string;
}

export interface Destination {
  id: string;
  slug: string;
  name: string;
  location: string;
  district: string;
  regionSlug: OdishaRegionSlug;
  region: string;
  category: TourismCategorySlug;
  categoryLabel: string;
  budgetTier: BudgetTierSlug;
  budgetTierLabel: string;
  shortDescription: string;
  overview: string;
  attractions: DestinationAttraction[];
  suggestedDuration: string;
  suggestedDaysMin: number;
  suggestedDaysMax: number;
  seasonalGuidance: string;
  travelStyle: string;
  travelTips: string[];
  nearbySlugs: string[];
  image: string;
  imageAlt: string;
  imageAttribution: string;
  featured: boolean;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export interface DestinationQueryParams {
  search?: string;
  category?: TourismCategorySlug | 'all';
  region?: OdishaRegionSlug | 'all';
  budget?: BudgetTierSlug | 'all';
  sort?: DestinationSortOption;
}

export type DestinationDataSource = 'mongodb' | 'seed-fallback' | 'temporary-local-dataset';

export interface DestinationQueryResult {
  destinations: Destination[];
  totalCount: number;
  dataSource: DestinationDataSource;
}

export interface DestinationDetailResult {
  destination: Destination | null;
  nearbyDestinations: Destination[];
  resolvedFromAlias?: boolean;
  dataSource: DestinationDataSource;
}
