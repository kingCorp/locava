export function requestContext(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  return {
    ipAddress: forwarded?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip"),
    userAgent: request.headers.get("user-agent")?.slice(0, 500) ?? null,
  };
}

export type Pagination = { page: number; limit: number; total: number };

export function apiSuccess<T>(data: T, message = "Success", statusCode = 200) {
  return Response.json({
    data,
    errors: null,
    isSuccessful: true,
    message,
    statusCode: String(statusCode),
  }, { status: statusCode });
}

export function apiPaginatedSuccess<T>(data: T, pagination: Pagination, message = "Success") {
  return Response.json({
    data,
    errors: null,
    isSuccessful: true,
    message,
    statusCode: "200",
    pagination: {
      ...pagination,
      totalPages: Math.ceil(pagination.total / pagination.limit),
    },
  }, { status: 200 });
}

export function apiError(message: string, statusCode: number, errors?: unknown) {
  return Response.json({
    data: null,
    errors: errors ?? message,
    isSuccessful: false,
    message,
    statusCode: String(statusCode),
  }, { status: statusCode });
}

export const jsonError = apiError;
