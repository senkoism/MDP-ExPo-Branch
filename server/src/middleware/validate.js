/**
 * Validates req.body, req.query, and req.params against Zod schemas.
 * Attaches parsed values back onto req.validated (and req.body when provided).
 */
export function validate({ body, query, params } = {}) {
  return (req, res, next) => {
    const details = [];
    const validated = {};

    if (params) {
      const result = params.safeParse(req.params);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            path: ['params', ...issue.path].join('.'),
            message: issue.message,
          });
        }
      } else {
        validated.params = result.data;
      }
    }

    if (query) {
      const result = query.safeParse(req.query);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            path: ['query', ...issue.path].join('.'),
            message: issue.message,
          });
        }
      } else {
        validated.query = result.data;
      }
    }

    if (body) {
      const result = body.safeParse(req.body);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            path: issue.path.join('.') || 'body',
            message: issue.message,
          });
        }
      } else {
        req.body = result.data;
        validated.body = result.data;
      }
    }

    if (details.length > 0) {
      return res.status(400).json({
        success: false,
        message: details[0]?.message || 'Validation failed',
        details,
      });
    }

    req.validated = validated;
    return next();
  };
}

