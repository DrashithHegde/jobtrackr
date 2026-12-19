const ApiError = require('../utils/ApiError');

const OBJECT_ID = /^[a-f\d]{24}$/i;

// Each detail names its field so the client can show the message next to the right input.
function toDetails(issues) {
  return issues.map((issue) => ({
    field: issue.path.length ? issue.path.join('.') : 'body',
    message: issue.message,
  }));
}

// Validates req[source] ('body' or 'query') against a zod schema and replaces it with the
// parsed result, so controllers only ever see whitelisted, typed values.
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      return next(ApiError.badRequest('Validation failed', toDetails(result.error.issues)));
    }
    req[source] = result.data;
    next();
  };
}

function validateObjectId(req, res, next) {
  if (!OBJECT_ID.test(req.params.id)) {
    return next(
      ApiError.badRequest('Invalid application id', [
        { field: 'id', message: 'Must be a 24-character hex ObjectId' },
      ]),
    );
  }
  next();
}

module.exports = { validate, validateObjectId };
