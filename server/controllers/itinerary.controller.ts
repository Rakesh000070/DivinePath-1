import type { Request, Response } from 'express';
import type { PublicUser } from '../services/auth.service.ts';
import type { ItineraryService } from '../services/itinerary.service.ts';
import type { ItineraryGeneratorService } from '../services/itineraryGenerator.service.ts';
import { sendSuccess } from '../utils/apiResponse.ts';
import type { GenerateItineraryBody } from '../validators/generateItinerary.validator.ts';
import type {
  CreateItineraryBody,
  ItineraryIdParams,
  UpdateItineraryBody,
} from '../validators/itinerary.validator.ts';

export function createItineraryController(
  itineraryService: ItineraryService,
  itineraryGeneratorService: ItineraryGeneratorService,
  logLevel: 'silent' | 'error' | 'warn' | 'info' | 'debug' = 'info',
) {
  function logGenerateStage(stage: string, fields: Record<string, unknown>): void {
    if (logLevel === 'silent' || logLevel === 'error' || logLevel === 'warn') return;
    console.info(
      `[ai-itinerary] ${JSON.stringify({
        timestamp: new Date().toISOString(),
        stage,
        ...fields,
      })}`,
    );
  }

  return {
    async generate(_req: Request, res: Response): Promise<void> {
      const requestId = typeof res.locals.requestId === 'string' ? res.locals.requestId : undefined;
      const body = res.locals.validated?.body as GenerateItineraryBody;

      logGenerateStage('validation_passed', {
        requestId,
        durationDays: body.durationDays,
        destinationCount: body.destinationSlugs.length,
        timingMode: body.timingMode,
        fallbackMode: body.fallbackMode,
      });

      const result = await itineraryGeneratorService.generate(body, { requestId });

      logGenerateStage('response_sent', {
        requestId,
        status: 200,
        generationSource: result.generationSource,
        modelUsed: result.modelUsed,
        daysCount: result.itinerary.days.length,
        repairedOutput: result.repairedOutput,
      });

      sendSuccess(res, result, {
        meta: {
          generationSource: result.generationSource,
          modelUsed: result.modelUsed,
          repairedOutput: result.repairedOutput,
          budgetStatus: result.budget.budgetStatus,
        },
      });
    },

    async estimateBudget(_req: Request, res: Response): Promise<void> {
      const body = res.locals.validated?.body as GenerateItineraryBody;
      const result = await itineraryGeneratorService.estimateBudget(body);
      sendSuccess(res, result, {
        meta: {
          budgetStatus: result.budget.budgetStatus,
          deterministic: true,
        },
      });
    },

    async listMine(_req: Request, res: Response): Promise<void> {
      const user = res.locals.authUser as PublicUser;
      const result = await itineraryService.listForUser(user.id);
      sendSuccess(res, result.items, {
        meta: {
          count: result.items.length,
          persistenceMode: result.persistenceMode,
        },
      });
    },

    async create(_req: Request, res: Response): Promise<void> {
      const user = res.locals.authUser as PublicUser;
      const body = res.locals.validated?.body as CreateItineraryBody;
      const result = await itineraryService.createForUser(user.id, body);
      sendSuccess(res, result.item, {
        statusCode: 201,
        meta: { persistenceMode: result.persistenceMode },
      });
    },

    async getById(_req: Request, res: Response): Promise<void> {
      const user = res.locals.authUser as PublicUser;
      const params = res.locals.validated?.params as ItineraryIdParams;
      const result = await itineraryService.getByIdForUser(params.id, user.id);
      sendSuccess(res, result.item, {
        meta: { persistenceMode: result.persistenceMode },
      });
    },

    async update(_req: Request, res: Response): Promise<void> {
      const user = res.locals.authUser as PublicUser;
      const params = res.locals.validated?.params as ItineraryIdParams;
      const body = res.locals.validated?.body as UpdateItineraryBody;
      const result = await itineraryService.updateForUser(params.id, user.id, body);
      sendSuccess(res, result.item, {
        meta: { persistenceMode: result.persistenceMode },
      });
    },

    async duplicate(_req: Request, res: Response): Promise<void> {
      const user = res.locals.authUser as PublicUser;
      const params = res.locals.validated?.params as ItineraryIdParams;
      const result = await itineraryService.duplicateForUser(params.id, user.id);
      sendSuccess(res, result.item, {
        statusCode: 201,
        meta: { persistenceMode: result.persistenceMode },
      });
    },

    async remove(_req: Request, res: Response): Promise<void> {
      const user = res.locals.authUser as PublicUser;
      const params = res.locals.validated?.params as ItineraryIdParams;
      const result = await itineraryService.deleteForUser(params.id, user.id);
      sendSuccess(
        res,
        { deletedId: result.deletedId },
        { meta: { persistenceMode: result.persistenceMode } },
      );
    },
  };
}
