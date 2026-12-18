export interface PaginationQuery {
  page?: unknown;
  limit?: unknown;
}

export interface PaginationResult {
  page: number;
  limit: number;
  skip: number;
}

export function parsePagination(query: PaginationQuery = {}): PaginationResult {
  const rawPage = Number(query.page);
  const rawLimit = Number(query.limit);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 50) : 12;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

