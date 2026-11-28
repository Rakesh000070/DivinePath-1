import { Types } from 'mongoose';
import { databaseManager } from '../config/database.ts';
import type { AppConfig } from '../config/env.ts';
import { ItineraryModel, type IItinerary } from '../models/Itinerary.model.ts';
import {
  EphemeralAuthItineraryStore,
  sharedEphemeralStore,
  type StoredItineraryRecord,
} from '../repositories/memoryStore.ts';
import type { PersistenceMode } from './auth.service.ts';
import {
  ForbiddenError,
  NotFoundError,
  ServiceUnavailableError,
} from '../utils/AppError.ts';
import type {
  CreateItineraryBody,
  UpdateItineraryBody,
} from '../validators/itinerary.validator.ts';

export interface PublicItinerary {
  id: string;
  userId: string;
  title: string;
  status: IItinerary['status'];
  startingCity: string;
  destinationSlugs: string[];
  customDestinationNotes: string;
  timingMode: 'dates' | 'duration';
  startDate?: string;
  endDate?: string;
  durationDays: number;
  travelers: {
    adults: number;
    children: number;
  };
  budget: IItinerary['budget'];
  transportation: {
    mode: IItinerary['transportation']['mode'];
    costBasis: IItinerary['transportation']['costBasis'];
    notes: string;
  };
  style: {
    interests: IItinerary['style']['interests'];
    travelCompanion: IItinerary['style']['travelCompanion'];
    travelPace: IItinerary['style']['travelPace'];
    dietaryRequirements: string;
    accessibilityRequirements: string;
  };
  days: IItinerary['days'];
  createdAt: string;
  updatedAt: string;
}

function formatDateOnly(value: Date | string | undefined): string | undefined {
  if (!value) return undefined;
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return value.slice(0, 10);
}

function toPublicItinerary(
  record: (IItinerary & { _id?: unknown; id?: string }) | StoredItineraryRecord,
): PublicItinerary {
  const id = 'id' in record && record.id ? record.id : String((record as { _id?: unknown })._id);
  const ownerId = record.userId ? String(record.userId) : '';

  return {
    id,
    userId: ownerId,
    title: record.title,
    status: record.status,
    startingCity: record.startingCity,
    destinationSlugs: [...(record.destinationSlugs ?? [])],
    customDestinationNotes: record.customDestinationNotes ?? '',
    timingMode: record.timingMode,
    ...(record.startDate ? { startDate: formatDateOnly(record.startDate) } : {}),
    ...(record.endDate ? { endDate: formatDateOnly(record.endDate) } : {}),
    durationDays: record.durationDays,
    travelers: {
      adults: record.travelers.adults,
      children: record.travelers.children,
    },
    budget: { ...record.budget },
    transportation: {
      mode: record.transportation.mode,
      costBasis: record.transportation.costBasis,
      notes: record.transportation.notes ?? '',
    },
    style: {
      interests: [...record.style.interests],
      travelCompanion: record.style.travelCompanion,
      travelPace: record.style.travelPace,
      dietaryRequirements: record.style.dietaryRequirements ?? '',
      accessibilityRequirements: record.style.accessibilityRequirements ?? '',
    },
    days: (record.days ?? []).map((day) => ({
      ...day,
      activities: [...(day.activities ?? [])],
    })),
    createdAt:
      record.createdAt instanceof Date
        ? record.createdAt.toISOString()
        : new Date().toISOString(),
    updatedAt:
      record.updatedAt instanceof Date
        ? record.updatedAt.toISOString()
        : new Date().toISOString(),
  };
}

function parseOptionalUtcDate(iso: string | undefined): Date | undefined {
  if (!iso) return undefined;
  return new Date(`${iso}T00:00:00.000Z`);
}

function buildDuplicateTitle(originalTitle: string): string {
  const base = originalTitle.trim();
  const candidate = base.endsWith('(Copy)') ? `${base} 2` : `${base} (Copy)`;
  return candidate.length > 140 ? `${candidate.slice(0, 133).trim()} (Copy)` : candidate;
}

export class ItineraryService {
  private readonly cfg: Pick<AppConfig, 'allowSeedFallback' | 'isTest'>;
  private readonly store: EphemeralAuthItineraryStore;

  constructor(
    cfg: Pick<AppConfig, 'allowSeedFallback' | 'isTest'>,
    store: EphemeralAuthItineraryStore = sharedEphemeralStore,
  ) {
    this.cfg = cfg;
    this.store = store;
  }

  private canUseEphemeralFallback(): boolean {
    return this.cfg.isTest || this.cfg.allowSeedFallback;
  }

  async listForUser(
    ownerUserId: string,
  ): Promise<{ items: PublicItinerary[]; persistenceMode: PersistenceMode }> {
    if (databaseManager.isConnected()) {
      const docs = await ItineraryModel.find({ userId: new Types.ObjectId(ownerUserId) })
        .sort({ updatedAt: -1 })
        .lean();

      return {
        items: docs.map((doc) => toPublicItinerary(doc as IItinerary & { _id?: unknown })),
        persistenceMode: 'mongodb',
      };
    }

    if (!this.canUseEphemeralFallback()) {
      throw new ServiceUnavailableError('Database connection is required to load saved trips.');
    }

    const items = Array.from(this.store.itineraries.values())
      .filter((item) => item.userId === ownerUserId)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .map((item) => toPublicItinerary(item));

    return { items, persistenceMode: 'ephemeral-dev-fallback' };
  }

  async createForUser(
    ownerUserId: string,
    input: CreateItineraryBody,
  ): Promise<{ item: PublicItinerary; persistenceMode: PersistenceMode }> {
    const startDate =
      input.timingMode === 'dates' ? parseOptionalUtcDate(input.startDate) : undefined;
    const endDate = input.timingMode === 'dates' ? parseOptionalUtcDate(input.endDate) : undefined;

    const payload: Omit<IItinerary, 'createdAt' | 'updatedAt'> = {
      userId: new Types.ObjectId(ownerUserId),
      title: input.title,
      status: input.status ?? 'draft',
      startingCity: input.startingCity,
      destinationSlugs: input.destinationSlugs,
      customDestinationNotes: input.customDestinationNotes ?? '',
      timingMode: input.timingMode,
      startDate,
      endDate,
      durationDays: input.durationDays,
      travelers: { ...input.travelers },
      budget: { ...input.budget },
      transportation: {
        mode: input.transportation.mode,
        costBasis: input.transportation.costBasis,
        notes: input.transportation.notes ?? '',
      },
      style: {
        interests: [...input.style.interests],
        travelCompanion: input.style.travelCompanion,
        travelPace: input.style.travelPace,
        dietaryRequirements: input.style.dietaryRequirements ?? '',
        accessibilityRequirements: input.style.accessibilityRequirements ?? '',
      },
      days: input.days ?? [],
    };

    if (databaseManager.isConnected()) {
      const created = await ItineraryModel.create(payload);
      return {
        item: toPublicItinerary(created),
        persistenceMode: 'mongodb',
      };
    }

    if (!this.canUseEphemeralFallback()) {
      throw new ServiceUnavailableError('Database connection is required to save itineraries.');
    }

    const candidate = new ItineraryModel(payload);
    await candidate.validate();

    const now = new Date();
    const id = new Types.ObjectId().toHexString();
    const record: StoredItineraryRecord = {
      ...payload,
      id,
      userId: ownerUserId,
      createdAt: now,
      updatedAt: now,
    };
    this.store.itineraries.set(id, record);

    return {
      item: toPublicItinerary(record),
      persistenceMode: 'ephemeral-dev-fallback',
    };
  }

  async getByIdForUser(
    itineraryId: string,
    ownerUserId: string,
  ): Promise<{ item: PublicItinerary; persistenceMode: PersistenceMode }> {
    if (databaseManager.isConnected()) {
      const doc = await ItineraryModel.findById(itineraryId).lean();
      if (!doc) {
        throw new NotFoundError('Saved itinerary was not found.');
      }
      if (String(doc.userId) !== ownerUserId) {
        throw new ForbiddenError('You do not have permission to access this itinerary.');
      }

      return {
        item: toPublicItinerary(doc as IItinerary & { _id?: unknown }),
        persistenceMode: 'mongodb',
      };
    }

    if (!this.canUseEphemeralFallback()) {
      throw new ServiceUnavailableError('Database connection is required.');
    }

    const record = this.store.itineraries.get(itineraryId);
    if (!record) {
      throw new NotFoundError('Saved itinerary was not found.');
    }
    if (record.userId !== ownerUserId) {
      throw new ForbiddenError('You do not have permission to access this itinerary.');
    }

    return {
      item: toPublicItinerary(record),
      persistenceMode: 'ephemeral-dev-fallback',
    };
  }

  async updateForUser(
    itineraryId: string,
    ownerUserId: string,
    patch: UpdateItineraryBody,
  ): Promise<{ item: PublicItinerary; persistenceMode: PersistenceMode }> {
    if (databaseManager.isConnected()) {
      const doc = await ItineraryModel.findById(itineraryId);
      if (!doc) {
        throw new NotFoundError('Saved itinerary was not found.');
      }
      if (String(doc.userId) !== ownerUserId) {
        throw new ForbiddenError('You do not have permission to modify this itinerary.');
      }

      if (patch.title !== undefined) doc.title = patch.title;
      if (patch.status !== undefined) doc.status = patch.status;
      if (patch.startingCity !== undefined) doc.startingCity = patch.startingCity;
      if (patch.destinationSlugs !== undefined) doc.destinationSlugs = patch.destinationSlugs;
      if (patch.customDestinationNotes !== undefined) {
        doc.customDestinationNotes = patch.customDestinationNotes;
      }
      if (patch.timingMode !== undefined) {
        doc.timingMode = patch.timingMode;
        if (patch.timingMode === 'duration') {
          doc.startDate = undefined;
          doc.endDate = undefined;
        }
      }
      if (patch.startDate !== undefined) doc.startDate = parseOptionalUtcDate(patch.startDate);
      if (patch.endDate !== undefined) doc.endDate = parseOptionalUtcDate(patch.endDate);
      if (patch.durationDays !== undefined) doc.durationDays = patch.durationDays;
      if (patch.travelers !== undefined) doc.travelers = { ...patch.travelers };
      if (patch.budget !== undefined) doc.budget = { ...patch.budget };
      if (patch.transportation !== undefined) {
        doc.transportation = {
          mode: patch.transportation.mode,
          costBasis: patch.transportation.costBasis,
          notes: patch.transportation.notes ?? '',
        };
      }
      if (patch.style !== undefined) {
        doc.style = {
          interests: [...patch.style.interests],
          travelCompanion: patch.style.travelCompanion,
          travelPace: patch.style.travelPace,
          dietaryRequirements: patch.style.dietaryRequirements ?? '',
          accessibilityRequirements: patch.style.accessibilityRequirements ?? '',
        };
      }
      if (patch.days !== undefined) doc.days = patch.days;

      await doc.save();

      return {
        item: toPublicItinerary(doc),
        persistenceMode: 'mongodb',
      };
    }

    if (!this.canUseEphemeralFallback()) {
      throw new ServiceUnavailableError('Database connection is required.');
    }

    const existing = this.store.itineraries.get(itineraryId);
    if (!existing) {
      throw new NotFoundError('Saved itinerary was not found.');
    }
    if (existing.userId !== ownerUserId) {
      throw new ForbiddenError('You do not have permission to modify this itinerary.');
    }

    const nextTimingMode = patch.timingMode ?? existing.timingMode;
    const updated: StoredItineraryRecord = {
      ...existing,
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.startingCity !== undefined ? { startingCity: patch.startingCity } : {}),
      ...(patch.destinationSlugs !== undefined ? { destinationSlugs: patch.destinationSlugs } : {}),
      ...(patch.customDestinationNotes !== undefined
        ? { customDestinationNotes: patch.customDestinationNotes }
        : {}),
      timingMode: nextTimingMode,
      startDate:
        nextTimingMode === 'duration'
          ? undefined
          : patch.startDate !== undefined
            ? parseOptionalUtcDate(patch.startDate)
            : existing.startDate,
      endDate:
        nextTimingMode === 'duration'
          ? undefined
          : patch.endDate !== undefined
            ? parseOptionalUtcDate(patch.endDate)
            : existing.endDate,
      ...(patch.durationDays !== undefined ? { durationDays: patch.durationDays } : {}),
      ...(patch.travelers !== undefined ? { travelers: { ...patch.travelers } } : {}),
      ...(patch.budget !== undefined ? { budget: { ...patch.budget } } : {}),
      ...(patch.transportation !== undefined
        ? {
            transportation: {
              mode: patch.transportation.mode,
              costBasis: patch.transportation.costBasis,
              notes: patch.transportation.notes ?? '',
            },
          }
        : {}),
      ...(patch.style !== undefined
        ? {
            style: {
              interests: [...patch.style.interests],
              travelCompanion: patch.style.travelCompanion,
              travelPace: patch.style.travelPace,
              dietaryRequirements: patch.style.dietaryRequirements ?? '',
              accessibilityRequirements: patch.style.accessibilityRequirements ?? '',
            },
          }
        : {}),
      ...(patch.days !== undefined ? { days: patch.days } : {}),
      updatedAt: new Date(),
    };

    const candidate = new ItineraryModel({
      ...updated,
      userId: new Types.ObjectId(ownerUserId),
    });
    await candidate.validate();

    this.store.itineraries.set(itineraryId, updated);

    return {
      item: toPublicItinerary(updated),
      persistenceMode: 'ephemeral-dev-fallback',
    };
  }

  async duplicateForUser(
    itineraryId: string,
    ownerUserId: string,
  ): Promise<{ item: PublicItinerary; persistenceMode: PersistenceMode }> {
    const { item: source } = await this.getByIdForUser(itineraryId, ownerUserId);

    return this.createForUser(ownerUserId, {
      title: buildDuplicateTitle(source.title),
      status: 'draft',
      startingCity: source.startingCity,
      destinationSlugs: [...source.destinationSlugs],
      customDestinationNotes: source.customDestinationNotes,
      timingMode: source.timingMode,
      ...(source.timingMode === 'dates' && source.startDate ? { startDate: source.startDate } : {}),
      ...(source.timingMode === 'dates' && source.endDate ? { endDate: source.endDate } : {}),
      durationDays: source.durationDays,
      travelers: { ...source.travelers },
      budget: { ...source.budget },
      transportation: { ...source.transportation },
      style: {
        ...source.style,
        interests: [...source.style.interests],
      },
      days: source.days.map((day) => ({ ...day, activities: [...day.activities] })),
    });
  }

  async deleteForUser(
    itineraryId: string,
    ownerUserId: string,
  ): Promise<{ deletedId: string; persistenceMode: PersistenceMode }> {
    if (databaseManager.isConnected()) {
      const doc = await ItineraryModel.findById(itineraryId);
      if (!doc) {
        throw new NotFoundError('Saved itinerary was not found.');
      }
      if (String(doc.userId) !== ownerUserId) {
        throw new ForbiddenError('You do not have permission to delete this itinerary.');
      }

      await doc.deleteOne();
      return { deletedId: itineraryId, persistenceMode: 'mongodb' };
    }

    if (!this.canUseEphemeralFallback()) {
      throw new ServiceUnavailableError('Database connection is required.');
    }

    const record = this.store.itineraries.get(itineraryId);
    if (!record) {
      throw new NotFoundError('Saved itinerary was not found.');
    }
    if (record.userId !== ownerUserId) {
      throw new ForbiddenError('You do not have permission to delete this itinerary.');
    }

    this.store.itineraries.delete(itineraryId);
    return { deletedId: itineraryId, persistenceMode: 'ephemeral-dev-fallback' };
  }
}
