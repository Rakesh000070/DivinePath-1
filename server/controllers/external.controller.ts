import type { Request, Response } from 'express';
import type { WeatherService } from '../services/weather.service.ts';
import { sendSuccess } from '../utils/apiResponse.ts';
import type {
  WeatherDestinationParams,
  WeatherForecastQuery,
} from '../validators/external.validator.ts';

export function createExternalController(weatherService: WeatherService) {
  return {
    async getDestinationWeather(_req: Request, res: Response): Promise<void> {
      const params = res.locals.validated?.params as WeatherDestinationParams;
      const query = res.locals.validated?.query as WeatherForecastQuery;
      const forecast = await weatherService.getDestinationForecast(params.slug, query.days);

      sendSuccess(res, forecast, {
        meta: {
          provider: forecast.provider,
          cached: forecast.cached,
          fetchedAt: forecast.fetchedAt,
        },
      });
    },
  };
}
