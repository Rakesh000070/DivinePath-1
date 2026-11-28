import { GoogleGenAI, Type, type Schema } from '@google/genai';
import type { AppConfig } from '../config/env.ts';
import { AppError, ServiceUnavailableError } from './AppError.ts';

export interface StructuredAiRequest {
  systemInstruction: string;
  prompt: string;
  responseSchema: Schema;
}

export interface StructuredAiProvider {
  readonly modelName: string;
  generateStructuredJson(request: StructuredAiRequest): Promise<string>;
}

const ITINERARY_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  required: [
    'suggestedTitle',
    'tripSummary',
    'geographicalGroupingNote',
    'days',
    'destinationHighlights',
    'transportSuggestions',
    'expenseCategoryNotes',
    'assumptions',
    'warnings',
    'costSavingAlternatives',
  ],
  properties: {
    suggestedTitle: {
      type: Type.STRING,
      description: 'Concise trip title (3-120 chars) reflecting the Odisha route and duration.',
    },
    tripSummary: {
      type: Type.STRING,
      description: '2-4 sentence overview explaining the itinerary flow, pacing, and regional focus.',
    },
    geographicalGroupingNote: {
      type: Type.STRING,
      description: 'Brief explanation of how stops are ordered to minimize backtracking across Odisha.',
    },
    days: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          'dayNumber',
          'title',
          'destinationSlug',
          'destinationName',
          'region',
          'morning',
          'afternoon',
          'evening',
          'activities',
          'transportSuggestion',
        ],
        properties: {
          dayNumber: { type: Type.INTEGER },
          title: { type: Type.STRING },
          destinationSlug: {
            type: Type.STRING,
            description: 'Must match one of the eligible Odisha destination slugs provided in the prompt.',
          },
          destinationName: { type: Type.STRING },
          region: { type: Type.STRING },
          morning: { type: Type.STRING },
          afternoon: { type: Type.STRING },
          evening: { type: Type.STRING },
          activities: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          transportSuggestion: { type: Type.STRING },
          foodSuggestion: { type: Type.STRING },
          notes: { type: Type.STRING },
        },
      },
    },
    destinationHighlights: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['slug', 'name', 'region', 'whySelected'],
        properties: {
          slug: { type: Type.STRING },
          name: { type: Type.STRING },
          region: { type: Type.STRING },
          whySelected: { type: Type.STRING },
        },
      },
    },
    transportSuggestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    expenseCategoryNotes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['category', 'guidance'],
        properties: {
          category: {
            type: Type.STRING,
            enum: [
              'travel',
              'accommodation',
              'food',
              'localTransport',
              'sightseeing',
              'activities',
              'miscellaneous',
            ],
          },
          guidance: { type: Type.STRING },
        },
      },
    },
    assumptions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    warnings: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    costSavingAlternatives: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
};

export function getItineraryResponseSchema(): Schema {
  return ITINERARY_RESPONSE_SCHEMA;
}

function getHttpStatusFromError(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const record = err as { status?: unknown; statusCode?: unknown; code?: unknown };
  if (typeof record.status === 'number') return record.status;
  if (typeof record.statusCode === 'number') return record.statusCode;
  if (typeof record.code === 'number') return record.code;
  return undefined;
}

function isRetryableUpstreamError(err: unknown): boolean {
  const status = getHttpStatusFromError(err);
  if (status === 408 || status === 429 || (status !== undefined && status >= 500)) {
    return true;
  }
  const message = err instanceof Error ? err.message.toLowerCase() : '';
  return message.includes('fetch failed') || message.includes('econnreset') || message.includes('etimedout');
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(
        new AppError(
          `AI itinerary generation timed out after ${Math.round(timeoutMs / 1000)} seconds. Please try again.`,
          504,
          'AI_TIMEOUT',
        ),
      );
    }, timeoutMs);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function mapGeminiError(err: unknown): AppError {
  if (err instanceof AppError) return err;

  const status = getHttpStatusFromError(err);
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (status === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return new AppError(
      'The AI itinerary service is temporarily rate-limited or out of quota. Please wait a moment and try again.',
      429,
      'AI_QUOTA_EXCEEDED',
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied')
  ) {
    return new ServiceUnavailableError(
      'The server Gemini API credentials could not be authorized. Verify GEMINI_API_KEY in server configuration.',
    );
  }

  if (status === 404 || lower.includes('not_found')) {
    return new ServiceUnavailableError(
      'The configured Gemini model is currently unavailable. Verify GEMINI_MODEL in server configuration.',
    );
  }

  return new ServiceUnavailableError(
    'The AI itinerary service is currently unavailable. Please retry shortly or preview the clearly labelled sample-data fallback.',
  );
}

export class GeminiStructuredProvider implements StructuredAiProvider {
  private readonly cfg: Pick<AppConfig, 'geminiApiKey' | 'geminiModel' | 'aiTimeoutMs'>;
  private client: GoogleGenAI | null = null;
  readonly modelName: string;

  constructor(cfg: Pick<AppConfig, 'geminiApiKey' | 'geminiModel' | 'aiTimeoutMs'>) {
    this.cfg = cfg;
    this.modelName = cfg.geminiModel || 'gemini-4-hydrogen';
  }

  private getClient(): GoogleGenAI {
    if (!this.cfg.geminiApiKey) {
      throw new AppError(
        'Server-side GEMINI_API_KEY is not configured. Configure GEMINI_API_KEY on the server or use the clearly labelled sample-data fallback.',
        503,
        'AI_UNAVAILABLE',
      );
    }

    if (!this.client) {
      this.client = new GoogleGenAI({
        apiKey: this.cfg.geminiApiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    }

    return this.client;
  }

  async generateStructuredJson(request: StructuredAiRequest): Promise<string> {
    const ai = this.getClient();
    const maxAttempts = 2;
    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await withTimeout(
          ai.models.generateContent({
            model: this.modelName,
            contents: request.prompt,
            config: {
              systemInstruction: request.systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: request.responseSchema,
            },
          }),
          this.cfg.aiTimeoutMs,
        );

        const text = response.text?.trim();
        if (!text) {
          throw new AppError(
            'The AI service returned an empty itinerary response.',
            502,
            'MALFORMED_AI_OUTPUT',
          );
        }

        return text;
      } catch (err) {
        lastError = err;
        if (err instanceof AppError && err.code === 'AI_TIMEOUT') {
          throw err;
        }
        if (attempt < maxAttempts && isRetryableUpstreamError(err)) {
          await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
          continue;
        }
        throw mapGeminiError(err);
      }
    }

    throw mapGeminiError(lastError);
  }
}
