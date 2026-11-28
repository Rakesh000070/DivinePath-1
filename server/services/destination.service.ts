import type { SortOrder } from 'mongoose';
import { databaseManager } from '../config/database.ts';
import type { AppConfig } from '../config/env.ts';
import {
  getDestinationCoordinates,
  type DestinationCoordinates,
} from '../data/destinationCoordinates.ts';
import {
  DESTINATION_SLUG_ALIASES,
  SEED_DESTINATIONS,
} from '../data/seedDestinationsData.ts';
import { DestinationModel, type IDestination } from '../models/Destination.model.ts';
import { NotFoundError, ServiceUnavailableError } from '../utils/AppError.ts';
import { escapeRegex } from '../utils/sanitize.ts';
import type {
  DestinationSortOption,
  ListDestinationsQuery,
} from '../validators/destination.validator.ts';

export type DestinationDataSource = 'mongodb' | 'seed-fallback';

export interface PublicDestination extends IDestination {
  id: string;
  coordinates: DestinationCoordinates;
}

export interface DestinationListResult {
  items: PublicDestination[];
  meta: {
    totalCount: number;
    filteredCount: number;
    page: number;
    limit: number;
    totalPages: number;
    dataSource: DestinationDataSource;
    databaseConnected: boolean;
  };
}

export interface DestinationDetailResult {
  destination: PublicDestination;
  nearbyDestinations: PublicDestination[];
  resolvedFromAlias: boolean;
  meta: {
    dataSource: DestinationDataSource;
    databaseConnected: boolean;
  };
}

function toPublicDestination(doc: IDestination & { _id?: unknown; id?: string }): PublicDestination {
  const { _id, ...rest } = doc;
  const fallbackCoords = getDestinationCoordinates(doc.slug);
  const coordinates =
    doc.coordinates &&
    typeof doc.coordinates.lat === 'number' &&
    typeof doc.coordinates.lng === 'number'
      ? doc.coordinates
      : fallbackCoords;

  return {
    ...rest,
    id: doc.id ?? (_id ? String(_id) : `odisha-${doc.slug}`),
    coordinates,
  };
}

function buildMongoSort(sort: DestinationSortOption): Record<string, SortOrder> {
  switch (sort) {
    case 'name-asc':
      return { name: 1 };
    case 'name-desc':
      return { name: -1 };
    case 'duration-short':
      return { suggestedDaysMin: 1, name: 1 };
    case 'duration-long':
      return { suggestedDaysMax: -1, name: 1 };
    case 'featured':
    default:
      return { featured: -1, name: 1 };
  }
}

function sortInMemory(items: PublicDestination[], sort: DestinationSortOption): PublicDestination[] {
  const copy = [...items];
  switch (sort) {
    case 'name-asc':
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    case 'name-desc':
      return copy.sort((a, b) => b.name.localeCompare(a.name));
    case 'duration-short':
      return copy.sort(
        (a, b) => a.suggestedDaysMin - b.suggestedDaysMin || a.name.localeCompare(b.name),
      );
    case 'duration-long':
      return copy.sort(
        (a, b) => b.suggestedDaysMax - a.suggestedDaysMax || a.name.localeCompare(b.name),
      );
    case 'featured':
    default:
      return copy.sort(
        (a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name),
      );
  }
}

export class DestinationService {
  private readonly cfg: Pick<AppConfig, 'allowSeedFallback'>;

  constructor(cfg: Pick<AppConfig, 'allowSeedFallback'>) {
    this.cfg = cfg;
  }

  async list(query: ListDestinationsQuery): Promise<DestinationListResult> {
    const searchText = (query.q ?? query.search ?? '').trim();
    const { category, region, budget, featured, sort, page, limit } = query;

    if (databaseManager.isConnected()) {
      const filter: Record<string, unknown> = {};

      if (category !== 'all') {
        filter.category = category;
      }
      if (region !== 'all') {
        filter.regionSlug = region;
      }
      if (budget !== 'all') {
        filter.budgetTier = budget;
      }
      if (featured === 'true' || featured === 'false') {
        filter.featured = featured === 'true';
      }
      if (searchText) {
        const regex = new RegExp(escapeRegex(searchText), 'i');
        filter.$or = [
          { name: regex },
          { location: regex },
          { district: regex },
          { region: regex },
          { categoryLabel: regex },
          { budgetTierLabel: regex },
          { shortDescription: regex },
          { 'attractions.name': regex },
          { 'attractions.summary': regex },
        ];
      }

      const skip = (page - 1) * limit;
      const [docs, filteredCount, totalCount] = await Promise.all([
        DestinationModel.find(filter)
          .sort(buildMongoSort(sort))
          .skip(skip)
          .limit(limit)
          .lean(),
        DestinationModel.countDocuments(filter),
        DestinationModel.countDocuments({}),
      ]);

      return {
        items: docs.map((doc) => toPublicDestination(doc as IDestination & { _id?: unknown })),
        meta: {
          totalCount,
          filteredCount,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(filteredCount / limit)),
          dataSource: 'mongodb',
          databaseConnected: true,
        },
      };
    }

    if (!this.cfg.allowSeedFallback) {
      throw new ServiceUnavailableError(
        'Destination database is currently unavailable. Configure MONGODB_URI and retry.',
      );
    }

    const normalizedSearch = searchText.toLowerCase();
    const allItems = SEED_DESTINATIONS.map((item) => toPublicDestination(item));

    const filtered = allItems.filter((destination) => {
      if (category !== 'all' && destination.category !== category) return false;
      if (region !== 'all' && destination.regionSlug !== region) return false;
      if (budget !== 'all' && destination.budgetTier !== budget) return false;
      if (featured === 'true' && !destination.featured) return false;
      if (featured === 'false' && destination.featured) return false;

      if (!normalizedSearch) return true;

      const attractionText = destination.attractions
        .map((a) => `${a.name} ${a.summary}`)
        .join(' ')
        .toLowerCase();

      return (
        destination.name.toLowerCase().includes(normalizedSearch) ||
        destination.location.toLowerCase().includes(normalizedSearch) ||
        destination.district.toLowerCase().includes(normalizedSearch) ||
        destination.region.toLowerCase().includes(normalizedSearch) ||
        destination.categoryLabel.toLowerCase().includes(normalizedSearch) ||
        destination.budgetTierLabel.toLowerCase().includes(normalizedSearch) ||
        destination.shortDescription.toLowerCase().includes(normalizedSearch) ||
        attractionText.includes(normalizedSearch)
      );
    });

    const sorted = sortInMemory(filtered, sort);
    const startIndex = (page - 1) * limit;
    const paged = sorted.slice(startIndex, startIndex + limit);

    return {
      items: paged,
      meta: {
        totalCount: allItems.length,
        filteredCount: sorted.length,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(sorted.length / limit)),
        dataSource: 'seed-fallback',
        databaseConnected: false,
      },
    };
  }

  async getBySlug(rawSlug: string): Promise<DestinationDetailResult> {
    const normalizedSlug = rawSlug.trim().toLowerCase();
    const canonicalSlug = DESTINATION_SLUG_ALIASES[normalizedSlug] ?? normalizedSlug;
    const resolvedFromAlias = canonicalSlug !== normalizedSlug;

    if (databaseManager.isConnected()) {
      const doc = await DestinationModel.findOne({ slug: canonicalSlug }).lean();
      if (!doc) {
        throw new NotFoundError(`No Odisha destination found for slug "${rawSlug}".`);
      }

      const destination = toPublicDestination(doc as IDestination & { _id?: unknown });
      const nearbyDocs =
        destination.nearbySlugs.length > 0
          ? await DestinationModel.find({ slug: { $in: destination.nearbySlugs } }).lean()
          : [];

      const nearbyBySlug = new Map(
        nearbyDocs.map((item) => {
          const pub = toPublicDestination(item as IDestination & { _id?: unknown });
          return [pub.slug, pub] as const;
        }),
      );

      const nearbyDestinations = destination.nearbySlugs
        .map((slug) => nearbyBySlug.get(slug))
        .filter((item): item is PublicDestination => Boolean(item));

      return {
        destination,
        nearbyDestinations,
        resolvedFromAlias,
        meta: {
          dataSource: 'mongodb',
          databaseConnected: true,
        },
      };
    }

    if (!this.cfg.allowSeedFallback) {
      throw new ServiceUnavailableError(
        'Destination database is currently unavailable. Configure MONGODB_URI and retry.',
      );
    }

    const found = SEED_DESTINATIONS.find((item) => item.slug === canonicalSlug);
    if (!found) {
      throw new NotFoundError(`No Odisha destination found for slug "${rawSlug}".`);
    }

    const destination = toPublicDestination(found);
    const nearbyDestinations = destination.nearbySlugs
      .map((slug) => SEED_DESTINATIONS.find((item) => item.slug === slug))
      .filter((item): item is IDestination => Boolean(item))
      .map((item) => toPublicDestination(item));

    return {
      destination,
      nearbyDestinations,
      resolvedFromAlias,
      meta: {
        dataSource: 'seed-fallback',
        databaseConnected: false,
      },
    };
  }
}
