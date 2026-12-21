export interface SuccessResponse<T = unknown> {
  response: boolean;
  data: T;
  message: string;
}

export interface ErrorResponse {
  response: boolean;
  errors: object | [];
  message: string;
}

export interface PageResponse<T = unknown> {
  limit: number;
  total: number;
  page: number;
  totalPages: number;
  data: T;
}

export interface SuccessResponseRest<T = unknown> {
  count?: number | null;
  data: T;
  error?: number | null | string | object | [];
  status?: number | null;
  statusText: string;
}
