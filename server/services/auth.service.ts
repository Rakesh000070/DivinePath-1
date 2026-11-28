import bcrypt from 'bcryptjs';
import { Types } from 'mongoose';
import { databaseManager } from '../config/database.ts';
import type { AppConfig } from '../config/env.ts';
import { UserModel, type IUser, type UserRole } from '../models/User.model.ts';
import {
  EphemeralAuthItineraryStore,
  sharedEphemeralStore,
  type StoredUserRecord,
} from '../repositories/memoryStore.ts';
import {
  ConflictError,
  ServiceUnavailableError,
  UnauthorizedError,
} from '../utils/AppError.ts';
import { signAccessToken } from '../utils/jwt.ts';
import type { LoginBody, RegisterBody } from '../validators/auth.validator.ts';

export type PersistenceMode = 'mongodb' | 'ephemeral-dev-fallback';

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  homeCity: string;
  preferredCurrency: 'INR';
  createdAt: string;
  lastLoginAt?: string;
}

export interface AuthSessionResult {
  user: PublicUser;
  token: string;
  expiresIn: string;
  persistenceMode: PersistenceMode;
}

// Pre-computed dummy hash so login always runs bcrypt comparison even for unknown emails
const DUMMY_BCRYPT_HASH =
  '$2a$10$CwTycUXWue0Thq9StjUM0uJ8d7h5N8t5zH9C3nS6d8y2mP4gR5y9u';

function toPublicUser(record: {
  id?: string;
  _id?: unknown;
  email: string;
  fullName: string;
  role: UserRole;
  homeCity?: string;
  preferredCurrency?: 'INR';
  createdAt?: Date | string;
  lastLoginAt?: Date | string;
}): PublicUser {
  return {
    id: record.id ?? String(record._id),
    email: record.email,
    fullName: record.fullName,
    role: record.role,
    homeCity: record.homeCity ?? '',
    preferredCurrency: record.preferredCurrency ?? 'INR',
    createdAt:
      record.createdAt instanceof Date
        ? record.createdAt.toISOString()
        : typeof record.createdAt === 'string'
          ? record.createdAt
          : new Date().toISOString(),
    ...(record.lastLoginAt
      ? {
          lastLoginAt:
            record.lastLoginAt instanceof Date
              ? record.lastLoginAt.toISOString()
              : record.lastLoginAt,
        }
      : {}),
  };
}

export class AuthService {
  private readonly cfg: Pick<
    AppConfig,
    'jwtSecret' | 'jwtExpiresIn' | 'bcryptSaltRounds' | 'allowSeedFallback' | 'isTest'
  >;
  private readonly store: EphemeralAuthItineraryStore;

  constructor(
    cfg: Pick<
      AppConfig,
      'jwtSecret' | 'jwtExpiresIn' | 'bcryptSaltRounds' | 'allowSeedFallback' | 'isTest'
    >,
    store: EphemeralAuthItineraryStore = sharedEphemeralStore,
  ) {
    this.cfg = cfg;
    this.store = store;
  }

  private canUseEphemeralFallback(): boolean {
    return this.cfg.isTest || this.cfg.allowSeedFallback;
  }

  async register(input: RegisterBody): Promise<AuthSessionResult> {
    const email = input.email.trim().toLowerCase();
    const fullName = input.fullName.trim();
    const homeCity = input.homeCity?.trim() ?? '';

    const passwordHash = await bcrypt.hash(input.password, this.cfg.bcryptSaltRounds);

    if (databaseManager.isConnected()) {
      const existing = await UserModel.findOne({ email }).lean();
      if (existing) {
        throw new ConflictError('An account with this email address already exists.');
      }

      const created = await UserModel.create({
        email,
        passwordHash,
        fullName,
        homeCity: homeCity || undefined,
        role: 'traveler',
        preferredCurrency: 'INR',
        isActive: true,
        lastLoginAt: new Date(),
      });

      const user = toPublicUser(created);
      const token = signAccessToken(
        { sub: user.id, email: user.email, role: user.role },
        this.cfg,
      );

      return {
        user,
        token,
        expiresIn: this.cfg.jwtExpiresIn,
        persistenceMode: 'mongodb',
      };
    }

    if (!this.canUseEphemeralFallback()) {
      throw new ServiceUnavailableError(
        'Database connection is required for account registration. Please try again later.',
      );
    }

    if (this.store.usersByEmail.has(email)) {
      throw new ConflictError('An account with this email address already exists.');
    }

    // Validate against Mongoose UserModel schema before writing
    const candidate = new UserModel({
      email,
      passwordHash,
      fullName,
      homeCity: homeCity || undefined,
      role: 'traveler',
      preferredCurrency: 'INR',
      isActive: true,
    });
    await candidate.validate();

    const now = new Date();
    const id = new Types.ObjectId().toHexString();
    const record: StoredUserRecord = {
      id,
      email,
      passwordHash,
      fullName,
      role: 'traveler',
      homeCity: homeCity || undefined,
      preferredCurrency: 'INR',
      isActive: true,
      lastLoginAt: now,
      createdAt: now,
      updatedAt: now,
    };

    this.store.users.set(id, record);
    this.store.usersByEmail.set(email, id);

    const user = toPublicUser(record);
    const token = signAccessToken(
      { sub: user.id, email: user.email, role: user.role },
      this.cfg,
    );

    return {
      user,
      token,
      expiresIn: this.cfg.jwtExpiresIn,
      persistenceMode: 'ephemeral-dev-fallback',
    };
  }

  async login(input: LoginBody): Promise<AuthSessionResult> {
    const email = input.email.trim().toLowerCase();

    if (databaseManager.isConnected()) {
      const userDoc = await UserModel.findOne({ email }).select('+passwordHash');

      if (!userDoc || !userDoc.isActive) {
        await bcrypt.compare(input.password, DUMMY_BCRYPT_HASH);
        throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
      }

      const matches = await bcrypt.compare(input.password, userDoc.passwordHash);
      if (!matches) {
        throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
      }

      userDoc.lastLoginAt = new Date();
      await userDoc.save();

      const user = toPublicUser(userDoc as IUser & { _id: unknown });
      const token = signAccessToken(
        { sub: user.id, email: user.email, role: user.role },
        this.cfg,
      );

      return {
        user,
        token,
        expiresIn: this.cfg.jwtExpiresIn,
        persistenceMode: 'mongodb',
      };
    }

    if (!this.canUseEphemeralFallback()) {
      throw new ServiceUnavailableError(
        'Database connection is required for sign-in. Please try again later.',
      );
    }

    const userId = this.store.usersByEmail.get(email);
    const record = userId ? this.store.users.get(userId) : undefined;

    if (!record || !record.isActive) {
      await bcrypt.compare(input.password, DUMMY_BCRYPT_HASH);
      throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const matches = await bcrypt.compare(input.password, record.passwordHash);
    if (!matches) {
      throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    record.lastLoginAt = new Date();
    record.updatedAt = new Date();

    const user = toPublicUser(record);
    const token = signAccessToken(
      { sub: user.id, email: user.email, role: user.role },
      this.cfg,
    );

    return {
      user,
      token,
      expiresIn: this.cfg.jwtExpiresIn,
      persistenceMode: 'ephemeral-dev-fallback',
    };
  }

  async getProfileById(
    userId: string,
  ): Promise<{ user: PublicUser; persistenceMode: PersistenceMode }> {
    if (databaseManager.isConnected()) {
      if (!Types.ObjectId.isValid(userId)) {
        throw new UnauthorizedError('Invalid authentication session.', 'INVALID_SESSION');
      }
      const userDoc = await UserModel.findById(userId).lean();
      if (!userDoc || !userDoc.isActive) {
        throw new UnauthorizedError(
          'Account associated with this session is no longer active.',
          'INVALID_SESSION',
        );
      }

      return {
        user: toPublicUser(userDoc as IUser & { _id: unknown }),
        persistenceMode: 'mongodb',
      };
    }

    if (!this.canUseEphemeralFallback()) {
      throw new ServiceUnavailableError('Database connection is required.');
    }

    const record = this.store.users.get(userId);
    if (!record || !record.isActive) {
      throw new UnauthorizedError(
        'Session is no longer valid. Please sign in again.',
        'INVALID_SESSION',
      );
    }

    return {
      user: toPublicUser(record),
      persistenceMode: 'ephemeral-dev-fallback',
    };
  }
}
