/**
 * Wraps an async controller to catch errors and pass them to the error handler.
 * Eliminates the need for try-catch in every controller function.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
