import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai';
import type { AppConfig } from '../config/env.ts';
import { AppError } from './AppError.ts';
import { redactSecretsForLog } from './sanitize.ts';

export interface StructuredAiRequest {
  systemInstruction: string;
  prompt: string;
  responseSchema: Schema;
  requestId?: string;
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

export function mapGeminiError(err: unknown): AppError {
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

  if (lower.includes('api_key_invalid') || lower.includes('api key not valid')) {
    return new AppError(
      'The configured server GEMINI_API_KEY was rejected as invalid. Verify GEMINI_API_KEY in server configuration.',
      503,
      'AI_INVALID_API_KEY',
    );
  }

  if (
    lower.includes('api_key_http_referrer_blocked') ||
    lower.includes('referer') ||
    lower.includes('referrer') ||
    lower.includes('ip_address_blocked')
  ) {
    return new AppError(
      'The server GEMINI_API_KEY is blocked by API key restrictions (such as HTTP referrer or IP rules). Use a server-compatible Gemini API key.',
      503,
      'AI_KEY_RESTRICTED',
    );
  }

  if (status === 401 || lower.includes('unauthenticated')) {
    return new AppError(
      'The server Gemini API credentials could not be authenticated. Verify GEMINI_API_KEY in server configuration.',
      503,
      'AI_AUTH_ERROR',
    );
  }

  if (lower.includes('leaked') || lower.includes('revoked') || lower.includes('suspended')) {
    return new AppError(
      'The configured server GEMINI_API_KEY has been revoked or blocked (for example, reported as leaked). Generate a fresh Gemini API key and update GEMINI_API_KEY in server configuration.',
      503,
      'AI_KEY_REVOKED',
    );
  }

  if (
    lower.includes('api_key_service_blocked') ||
    lower.includes('service_disabled') ||
    lower.includes('not been used in project') ||
    lower.includes('not enabled') ||
    lower.includes('requests to this api generativelanguage')
  ) {
    return new AppError(
      'The configured server GEMINI_API_KEY is not permitted to call the Gemini Generative Language API (the API is disabled or blocked by key restrictions). Enable the Generative Language API or configure a valid Gemini API key.',
      503,
      'AI_API_NOT_ENABLED',
    );
  }

  if (status === 403 || lower.includes('permission_denied')) {
    return new AppError(
      'The Gemini API denied permission for the configured key or model. Verify that GEMINI_API_KEY is active for the Generative Language API and permitted to access GEMINI_MODEL.',
      503,
      'AI_PERMISSION_DENIED',
    );
  }

  if (status === 404 || lower.includes('not_found')) {
    return new AppError(
      'The configured Gemini model is currently unavailable or not found. Verify GEMINI_MODEL in server configuration.',
      503,
      'AI_MODEL_NOT_FOUND',
    );
  }

  if (status === 400 || lower.includes('invalid_argument')) {
    return new AppError(
      'The Gemini API rejected the itinerary generation request parameters. Check GEMINI_MODEL and server logs for details.',
      502,
      'AI_INVALID_REQUEST',
    );
  }

  return new AppError(
    'The AI itinerary service is currently unavailable. Please retry shortly or preview the clearly labelled sample-data fallback.',
    503,
    'AI_PROVIDER_ERROR',
  );
}

function supportsThinkingLevel(modelName: string): boolean {
  return /^gemini-[34]/i.test(modelName.trim());
}

export class GeminiStructuredProvider implements StructuredAiProvider {
  private readonly cfg: Pick<AppConfig, 'geminiApiKey' | 'geminiModel' | 'aiTimeoutMs'> & {
    logLevel?: AppConfig['logLevel'];
  };
  private client: GoogleGenAI | null = null;
  readonly modelName: string;

  constructor(
    cfg: Pick<AppConfig, 'geminiApiKey' | 'geminiModel' | 'aiTimeoutMs'> & {
      logLevel?: AppConfig['logLevel'];
    },
  ) {
    this.cfg = cfg;
    this.modelName = cfg.geminiModel || 'gemini-4-hydrogen';
  }

  private logStage(
    level: 'info' | 'warn' | 'error',
    stage: string,
    fields: Record<string, unknown>,
  ): void {
    if (this.cfg.logLevel === 'silent') return;
    if (this.cfg.logLevel === 'error' && level !== 'error') return;
    if (this.cfg.logLevel === 'warn' && level === 'info') return;

    const line = `[ai-itinerary] ${JSON.stringify({
      timestamp: new Date().toISOString(),
      stage,
      ...fields,
    })}`;
    if (level === 'error') {
      console.error(line);
    } else if (level === 'warn') {
      console.warn(line);
    } else {
      console.info(line);
    }
  }

  private getClient(requestId?: string): GoogleGenAI {
    if (!this.cfg.geminiApiKey) {
      this.logStage('warn', 'gemini_config_missing', {
        requestId,
        model: this.modelName,
        hasGeminiApiKey: false,
      });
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
    const ai = this.getClient(request.requestId);
    const maxAttempts = 2;
    let lastError: unknown;
    const useLowThinking = supportsThinkingLevel(this.modelName);

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const attemptStart = Date.now();
      this.logStage('info', 'gemini_request_started', {
        requestId: request.requestId,
        model: this.modelName,
        attempt,
        timeoutMs: this.cfg.aiTimeoutMs,
        thinkingLevel: useLowThinking ? ThinkingLevel.LOW : 'default',
      });

      try {
        const response = await withTimeout(
          ai.models.generateContent({
            model: this.modelName,
            contents: request.prompt,
            config: {
              systemInstruction: request.systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: request.responseSchema,
              ...(useLowThinking
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
            },
          }),
          this.cfg.aiTimeoutMs,
        );

        const text = response.text?.trim();
        const durationMs = Date.now() - attemptStart;
        if (!text) {
          this.logStage('warn', 'gemini_empty_response', {
            requestId: request.requestId,
            model: this.modelName,
            attempt,
            durationMs,
          });
          throw new AppError(
            'The AI service returned an empty itinerary response.',
            502,
            'MALFORMED_AI_OUTPUT',
          );
        }

        this.logStage('info', 'gemini_response_received', {
          requestId: request.requestId,
          model: this.modelName,
          attempt,
          durationMs,
          responseLength: text.length,
        });

        return text;
      } catch (err) {
        lastError = err;
        const durationMs = Date.now() - attemptStart;
        const upstreamStatus = getHttpStatusFromError(err);
        let mapped = mapGeminiError(err);
        if (mapped.code === 'AI_INVALID_API_KEY' && this.cfg.geminiApiKey.startsWith('AQ.')) {
          mapped = new AppError(
            'The configured server GEMINI_API_KEY appears to be a Vertex AI Express (AQ.*) key, which is not accepted by the Gemini Developer API. Configure a standard Gemini API key from Google AI Studio (AIza...) in server secrets or remove the custom override.',
            503,
            'AI_INVALID_API_KEY',
          );
        }

        this.logStage('error', 'gemini_request_failed', {
          requestId: request.requestId,
          model: this.modelName,
          attempt,
          durationMs,
          upstreamStatus: upstreamStatus ?? null,
          mappedStatus: mapped.statusCode,
          errorCode: mapped.code,
          errorName: err instanceof Error ? err.name : typeof err,
          sanitizedDetail: redactSecretsForLog(
            err instanceof Error ? err.message : String(err),
          ),
        });

        if (err instanceof AppError && err.code === 'AI_TIMEOUT') {
          throw err;
        }
        if (attempt < maxAttempts && isRetryableUpstreamError(err)) {
          await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
          continue;
        }
        throw mapped;
      }
    }

    throw mapGeminiError(lastError);
  }
}
