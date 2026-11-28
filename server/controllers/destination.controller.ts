import type { Request, Response } from 'express';
import type { DestinationService } from '../services/destination.service.ts';
import { sendSuccess } from '../utils/apiResponse.ts';
import type {
  DestinationSlugParams,
  ListDestinationsQuery,
} from '../validators/destination.validator.ts';

export function createDestinationController(destinationService: DestinationService) {
  return {
    async listDestinations(_req: Request, res: Response): Promise<void> {
      const query = (res.locals.validated?.query ?? {}) as ListDestinationsQuery;
      const result = await destinationService.list(query);
      sendSuccess(res, result.items, { meta: result.meta });
    },

    async getDestinationBySlug(_req: Request, res: Response): Promise<void> {
      const params = (res.locals.validated?.params ?? {}) as DestinationSlugParams;
      const result = await destinationService.getBySlug(params.slug);
      sendSuccess(
        res,
        {
          destination: result.destination,
          nearbyDestinations: result.nearbyDestinations,
          resolvedFromAlias: result.resolvedFromAlias,
        },
        { meta: result.meta },
      );
    },
  };
}
