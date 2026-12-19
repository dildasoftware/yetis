export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: Record<string, unknown>;

  constructor(code: string, message: string, status = 0, details: Record<string, unknown> = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/** Ağa hiç ulaşılamadığında kullanılan kod; sunucunun kodlarıyla çakışmaz. */
export const NETWORK_ERROR = 'NETWORK_ERROR';
