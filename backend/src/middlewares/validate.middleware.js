const ApiError = require('../utils/ApiError');

/**
 * Lightweight schema-free validation middleware for required fields & custom predicates.
 */
function requireFields(fields = []) {
  return (req, _res, next) => {
    const missing = [];
    for (const field of fields) {
      const val = req.body?.[field];
      if (val === undefined || val === null || String(val).trim() === '') {
        missing.push(field);
      }
    }
    if (missing.length > 0) {
      return next(
        new ApiError(400, `Missing required fields: ${missing.join(', ')}`, {
          missingFields: missing,
        })
      );
    }
    return next();
  };
}

module.exports = { requireFields };
