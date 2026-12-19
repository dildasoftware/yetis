import contentLinksContract from "@contracts/content_links_MAT.6.1.2.json";
import approvedPackageContract from "@contracts/package_approved.json";
import { strings } from "../lib/strings";
import type {
  ApiErrorCode,
  ApiErrorEnvelope,
  ContentLink,
  Package,
} from "./types";

const DEFAULT_API_BASE_URL = "/api/v1";

export class ApiClientError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details: Record<string, unknown>;

  constructor(
    code: ApiErrorCode,
    message: string,
    status: number,
    details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

function readEnvVar(key: string): string | undefined {
  const meta = import.meta as ImportMeta & {
    env?: Record<string, string | undefined>;
  };
  return meta.env?.[key];
}

function isMockMode(): boolean {
  return readEnvVar("VITE_USE_MOCKS") === "1";
}

function getApiBaseUrl(): string {
  const raw = readEnvVar("VITE_API_BASE_URL") ?? DEFAULT_API_BASE_URL;
  return raw.endsWith("/") ? raw.slice(0, -1) : raw;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  try {
    const data = (await response.json()) as Partial<ApiErrorEnvelope>;
    if (data?.error?.code && data?.error?.message) {
      return new ApiClientError(
        data.error.code,
        data.error.message,
        response.status,
        data.error.details ?? {},
      );
    }
  } catch {
    // Non-JSON error bodies fall back to status-based messages below.
  }
  if (response.status === 404) {
    return new ApiClientError("NOT_FOUND", strings.errors.notFound, 404);
  }
  return new ApiClientError(
    "AI_UNAVAILABLE",
    strings.errors.unexpected,
    response.status,
  );
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${getApiBaseUrl()}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Accept: "application/json",
        ...init?.headers,
      },
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new ApiClientError("AI_UNAVAILABLE", strings.errors.network, 0);
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }
  return (await response.json()) as T;
}

export async function getPackage(
  packageId: string,
  signal?: AbortSignal,
): Promise<Package> {
  throwIfAborted(signal);
  if (isMockMode()) {
    const mockPackage = approvedPackageContract as unknown as Package;
    if (packageId === mockPackage.id) {
      return structuredClone(mockPackage);
    }
    throw new ApiClientError("NOT_FOUND", strings.errors.notFound, 404);
  }
  return requestJson<Package>(
    `/packages/${encodeURIComponent(packageId)}`,
    signal ? { signal } : undefined,
  );
}

export async function getContentLinks(
  outcomeId: string,
  signal?: AbortSignal,
): Promise<ContentLink[]> {
  throwIfAborted(signal);
  if (isMockMode()) {
    const mockLinks = contentLinksContract as unknown as ContentLink[];
    return structuredClone(mockLinks).filter((item) =>
      item.outcome_ids.includes(outcomeId),
    );
  }
  const params = new URLSearchParams({ outcome_id: outcomeId });
  return requestJson<ContentLink[]>(
    `/content-links?${params.toString()}`,
    signal ? { signal } : undefined,
  );
}
