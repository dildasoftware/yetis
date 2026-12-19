import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';

export type ApiState<T> =
  { status: 'loading' } | { status: 'error'; error: ApiError } | { status: 'ready'; data: T };

function asApiError(error: unknown): ApiError {
  return error instanceof ApiError ? error : new ApiError('UNKNOWN', String(error));
}

const LOADING = { status: 'loading' } as const;

/**
 * Bir istemci fonksiyonunu çağırır; yükleniyor / hata / hazır durumunu ve yeniden deneme verir.
 * Sonuç istek anahtarıyla saklanır: anahtar değişince eski sonuç değil "yükleniyor" görünür.
 */
export function useApi<T>(load: () => Promise<T>, deps: readonly unknown[]) {
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([...deps, attempt]);
  const [result, setResult] = useState<{ key: string; state: ApiState<T> } | null>(null);

  useEffect(() => {
    let alive = true;
    load()
      .then((data) => alive && setResult({ key, state: { status: 'ready', data } }))
      .catch(
        (error: unknown) =>
          alive && setResult({ key, state: { status: 'error', error: asApiError(error) } }),
      );
    return () => {
      alive = false;
    };
    // load her çizimde yeni bir fonksiyon; yeniden yükleme yalnız deps ve "tekrar dene" ile
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const state: ApiState<T> = result?.key === key ? result.state : LOADING;
  return { state, retry };
}
