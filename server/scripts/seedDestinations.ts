import { databaseManager } from '../config/database.ts';
import { loadConfig } from '../config/env.ts';
import { SEED_DESTINATIONS } from '../data/seedDestinationsData.ts';
import { DestinationModel } from '../models/Destination.model.ts';

export interface SeedResult {
  dryRun: boolean;
  validatedCount: number;
  upsertedCount: number;
  modifiedCount: number;
  matchedCount: number;
}

/**
 * Validates every seed destination against the Mongoose DestinationModel schema
 * and safely upserts them by unique `slug` so repeated runs never create
 * duplicate records or drop unrelated collections.
 */
export async function seedDestinations(options?: { dryRun?: boolean }): Promise<SeedResult> {
  const dryRun = Boolean(options?.dryRun);

  // Validate every document against Mongoose schema before touching the database
  for (const item of SEED_DESTINATIONS) {
    const doc = new DestinationModel(item);
    await doc.validate();
  }

  if (dryRun) {
    return {
      dryRun: true,
      validatedCount: SEED_DESTINATIONS.length,
      upsertedCount: 0,
      modifiedCount: 0,
      matchedCount: 0,
    };
  }

  const cfg = loadConfig();
  if (!cfg.mongodbUri) {
    throw new Error(
      'MONGODB_URI is not configured. Set MONGODB_URI in your environment before running the destination seeder (or pass --dry-run to validate seed data).',
    );
  }

  const connected = await databaseManager.connect(cfg);
  if (!connected) {
    throw new Error('Could not connect to MongoDB. Check MONGODB_URI and network access.');
  }

  try {
    await DestinationModel.syncIndexes();

    const operations = SEED_DESTINATIONS.map((destination) => ({
      updateOne: {
        filter: { slug: destination.slug },
        update: { $set: destination },
        upsert: true,
      },
    }));

    const bulkResult = await DestinationModel.bulkWrite(operations, { ordered: false });

    return {
      dryRun: false,
      validatedCount: SEED_DESTINATIONS.length,
      upsertedCount: bulkResult.upsertedCount,
      modifiedCount: bulkResult.modifiedCount,
      matchedCount: bulkResult.matchedCount,
    };
  } finally {
    await databaseManager.disconnect();
  }
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith('seedDestinations.ts');

if (isDirectExecution) {
  const dryRun = process.argv.includes('--dry-run');
  seedDestinations({ dryRun })
    .then((result) => {
      console.info('[seed:destinations] Completed:', JSON.stringify(result));
      process.exit(0);
    })
    .catch((err: unknown) => {
      console.error(
        '[seed:destinations] Failed:',
        err instanceof Error ? err.message : String(err),
      );
      process.exit(1);
    });
}
