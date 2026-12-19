import type { ApiError } from '../api/client';
import { strings } from './strings';

type ErrorKey = keyof typeof strings.errors;

/** Hata koduna göre Türkçe başlık ve ne yapılacağı; bilinmeyen kod UNKNOWN metnine düşer. */
export function errorText(error: ApiError) {
  const key = (error.code in strings.errors ? error.code : 'UNKNOWN') as ErrorKey;
  return strings.errors[key];
}
