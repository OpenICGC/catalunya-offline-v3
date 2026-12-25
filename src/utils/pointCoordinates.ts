import {Position} from 'geojson';

const DECIMAL_NUMBER_REGEX = /^-?(?:\d+\.?\d*|\.\d+)$/;

export const isValidLongitude = (lon: unknown): lon is number =>
  typeof lon === 'number' && Number.isFinite(lon) && lon >= -180 && lon <= 180;

export const isValidLatitude = (lat: unknown): lat is number =>
  typeof lat === 'number' && Number.isFinite(lat) && lat >= -90 && lat <= 90;

export const isValidHeight = (height: unknown): height is number =>
  typeof height === 'number' && Number.isFinite(height);

export const isValidPointCoordinates = (coordinates?: Position): coordinates is Position =>
  Array.isArray(coordinates) &&
  coordinates.length >= 2 &&
  isValidLongitude(coordinates[0]) &&
  isValidLatitude(coordinates[1]);

export const parseCoordinateInput = (value: string): number | undefined => {
  const trimmed = value.trim();
  if (!DECIMAL_NUMBER_REGEX.test(trimmed)) {
    return undefined;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return undefined;
  }
  return parsed === 0 ? 0 : parsed;
};

export const formatCoordinate = (coord: unknown): string =>
  typeof coord === 'number' && Number.isFinite(coord)
    ? String(parseFloat(coord.toFixed(5)))
    : '';

export const formatHeight = (height: unknown): string =>
  isValidHeight(height) ? String(height) : '';
