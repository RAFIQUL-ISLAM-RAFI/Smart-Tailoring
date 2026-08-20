const ApiError = require('../utils/ApiError');

// Translates raw mssql errors into safe, user-friendly messages.
function translateSqlError(err) {
  const num = err.number;
  // Foreign key violation
  if (num === 547) {
    if (/FOREIGN KEY/i.test(err.message) && /DELETE/i.test(err.message || '')) {
      return new ApiError(409, 'This record cannot be deleted because other records still reference it.');
    }
    if (/FOREIGN KEY/i.test(err.message)) {
      return new ApiError(400, 'This record references a value that does not exist (invalid related ID).');
    }
    return new ApiError(409, 'Operation blocked by a database relationship constraint.');
  }
  // Primary key / unique violation
  if (num === 2627 || num === 2601) {
    return new ApiError(409, 'A record with that ID already exists.');
  }
  // Cannot insert NULL
  if (num === 515) {
    return new ApiError(400, 'A required field is missing.');
  }
  // String/data truncation or conversion
  if (num === 8152 || num === 245 || num === 8114) {
    return new ApiError(400, 'One or more fields contain invalid or oversized data.');
  }
  return null;
}

function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let apiErr = err;

  if (!err.isApiError) {
    const translated = translateSqlError(err);
    if (translated) {
      apiErr = translated;
    } else {
      console.error('[unhandled error]', err);
      apiErr = new ApiError(500, 'An unexpected server error occurred.');
    }
  }

  res.status(apiErr.statusCode || 500).json({
    success: false,
    message: apiErr.message,
    details: apiErr.details || undefined,
  });
}

module.exports = { errorHandler, notFoundHandler };
