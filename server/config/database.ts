import mongoose from 'mongoose';
import type { AppConfig } from './env.ts';

export type DatabaseStatus =
  | 'not_configured'
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'unavailable';

export interface DatabaseHealthSnapshot {
  status: DatabaseStatus;
  configured: boolean;
  readyState: number;
  dbName: string | null;
  lastError: string | null;
  lastConnectedAt: string | null;
}

function sanitizeDatabaseMessage(rawMessage: string): string {
  const redacted = rawMessage
    .replace(/mongodb(\+srv)?:\/\/[^\s@]+@/gi, 'mongodb://***@')
    .trim();

  if (
    redacted.includes('SSL alert number 80') ||
    redacted.includes('tlsv1 alert internal error')
  ) {
    return 'MongoDB TLS handshake was rejected. If using MongoDB Atlas, add 0.0.0.0/0 to Network Access (IP Access List) and verify MONGODB_URI.';
  }

  return redacted;
}

class DatabaseManager {
  private status: DatabaseStatus = 'not_configured';
  private configured = false;
  private lastError: string | null = null;
  private lastConnectedAt: string | null = null;
  private listenersBound = false;

  private bindListeners(): void {
    if (this.listenersBound) return;
    this.listenersBound = true;

    mongoose.connection.on('connected', () => {
      this.status = 'connected';
      this.lastError = null;
      this.lastConnectedAt = new Date().toISOString();
    });

    mongoose.connection.on('disconnected', () => {
      if (this.configured) {
        this.status = 'disconnected';
      }
    });

    mongoose.connection.on('error', (err: Error) => {
      this.status = 'unavailable';
      this.lastError = sanitizeDatabaseMessage(err.message);
    });
  }

  async connect(
    cfg: Pick<AppConfig, 'mongodbUri' | 'mongodbDbName' | 'logLevel'>,
  ): Promise<boolean> {
    this.bindListeners();

    if (!cfg.mongodbUri) {
      this.configured = false;
      this.status = 'not_configured';
      this.lastError = null;
      return false;
    }

    this.configured = true;

    if (mongoose.connection.readyState === 1) {
      this.status = 'connected';
      return true;
    }

    this.status = 'connecting';
    this.lastError = null;

    try {
      await mongoose.connect(cfg.mongodbUri, {
        dbName: cfg.mongodbDbName,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 20000,
        maxPoolSize: 10,
        family: 4,
      });
      this.status = 'connected';
      this.lastConnectedAt = new Date().toISOString();
      return true;
    } catch (err) {
      this.status = 'unavailable';
      const rawMessage = err instanceof Error ? err.message : 'MongoDB connection unavailable';
      this.lastError = sanitizeDatabaseMessage(rawMessage);
      if (cfg.logLevel !== 'silent') {
        console.info(
          '[database] MongoDB currently unreachable; serving seed fallback until connection is restored (check /api/v1/ready for details).',
        );
      }
      return false;
    }
  }

  async disconnect(): Promise<void> {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    this.status = this.configured ? 'disconnected' : 'not_configured';
  }

  isConnected(): boolean {
    return mongoose.connection.readyState === 1;
  }

  getHealth(): DatabaseHealthSnapshot {
    const readyState = mongoose.connection.readyState;
    const derivedStatus: DatabaseStatus = !this.configured
      ? 'not_configured'
      : readyState === 1
        ? 'connected'
        : readyState === 2
          ? 'connecting'
          : this.status;

    return {
      status: derivedStatus,
      configured: this.configured,
      readyState,
      dbName: readyState === 1 ? mongoose.connection.name || null : null,
      lastError: this.lastError,
      lastConnectedAt: this.lastConnectedAt,
    };
  }
}

export const databaseManager = new DatabaseManager();
