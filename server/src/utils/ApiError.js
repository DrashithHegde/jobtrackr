// An error with an HTTP status that the central error handler turns into a JSON response.
class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }

  static badRequest(message, details) {
    return new ApiError(400, message, details);
  }

  static notFound(message = 'Not found') {
    return new ApiError(404, message);
  }
}

module.exports = ApiError;
