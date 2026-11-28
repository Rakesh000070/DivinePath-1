export interface DestinationCoordinates {
  lat: number;
  lng: number;
}

export interface MapStopPoint {
  slug: string;
  name: string;
  region: string;
  subtitle?: string;
  coordinates: DestinationCoordinates;
  detailHref?: string;
  dayLabel?: string;
}

export interface WeatherCurrentSnapshot {
  observationTime: string;
  conditionText: string;
  conditionType: string;
  temperatureC: number;
  feelsLikeC: number;
  humidityPercent: number;
  windKmh: number;
  precipitationProbabilityPercent: number;
  uvIndex: number | null;
}

export interface WeatherDailySnapshot {
  date: string;
  conditionText: string;
  conditionType: string;
  minTempC: number;
  maxTempC: number;
  precipitationProbabilityPercent: number;
  humidityPercent: number | null;
  windKmh: number | null;
}

export interface WeatherActivityGuidance {
  severity: 'favorable' | 'advisory' | 'caution';
  headline: string;
  reasons: string[];
  suggestions: string[];
}

export interface DestinationWeatherForecast {
  destination: {
    slug: string;
    name: string;
    region: string;
    coordinates: DestinationCoordinates;
  };
  provider: 'google-weather' | 'openweather';
  providerLabel: string;
  fetchedAt: string;
  observationTime: string;
  timeZone: string;
  cached: boolean;
  current: WeatherCurrentSnapshot;
  daily: WeatherDailySnapshot[];
  activityGuidance: WeatherActivityGuidance;
  limitations: string[];
}

export type ExternalTravelMode = 'driving' | 'transit' | 'walking';
