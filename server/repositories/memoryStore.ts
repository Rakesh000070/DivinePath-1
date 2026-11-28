import type { IItinerary } from '../models/Itinerary.model.ts';
import type { IUser } from '../models/User.model.ts';

export interface StoredUserRecord extends Omit<IUser, 'createdAt' | 'updatedAt'> {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface StoredItineraryRecord
  extends Omit<IItinerary, 'userId' | 'createdAt' | 'updatedAt'> {
  id: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Ephemeral in-memory store used ONLY in automated tests or when MongoDB is
 * temporarily unreachable in development fallback mode. Every write is still
 * validated against the real Mongoose UserModel / ItineraryModel schemas.
 */
export class EphemeralAuthItineraryStore {
  readonly users = new Map<string, StoredUserRecord>();
  readonly usersByEmail = new Map<string, string>();
  readonly itineraries = new Map<string, StoredItineraryRecord>();

  reset(): void {
    this.users.clear();
    this.usersByEmail.clear();
    this.itineraries.clear();
  }
}

export const sharedEphemeralStore = new EphemeralAuthItineraryStore();
