const { AppError } = require('./errorHandler');

/**
 * Generic request body validator middleware factory.
 * @param {Object} rules - Validation rules, keyed by field name.
 *   Each rule is an object: { required, type, min, max, enum, match, message }
 * @returns Express middleware
 */
const validate = (rules) => {
  return (req, res, next) => {
    const errors = [];

    for (const [field, rule] of Object.entries(rules)) {
      const value = req.body[field];

      // Required check
      if (rule.required && (value === undefined || value === null || value === '')) {
        errors.push(rule.message || `${field} is required`);
        continue;
      }

      // Skip further checks if field is optional and not provided
      if (value === undefined || value === null) continue;

      // Type check
      if (rule.type === 'string' && typeof value !== 'string') {
        errors.push(`${field} must be a string`);
      }
      if (rule.type === 'number' && typeof value !== 'number') {
        errors.push(`${field} must be a number`);
      }
      if (rule.type === 'array' && !Array.isArray(value)) {
        errors.push(`${field} must be an array`);
      }

      // Min/Max for strings
      if (typeof value === 'string') {
        if (rule.min && value.length < rule.min) {
          errors.push(`${field} must be at least ${rule.min} characters`);
        }
        if (rule.max && value.length > rule.max) {
          errors.push(`${field} must not exceed ${rule.max} characters`);
        }
      }

      // Min/Max for numbers
      if (typeof value === 'number') {
        if (rule.min !== undefined && value < rule.min) {
          errors.push(`${field} must be at least ${rule.min}`);
        }
        if (rule.max !== undefined && value > rule.max) {
          errors.push(`${field} must not exceed ${rule.max}`);
        }
      }

      // Enum check
      if (rule.enum && !rule.enum.includes(value)) {
        errors.push(`${field} must be one of: ${rule.enum.join(', ')}`);
      }

      // Regex match
      if (rule.match && typeof value === 'string' && !rule.match.test(value)) {
        errors.push(rule.matchMessage || `${field} format is invalid`);
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
    }

    next();
  };
};

module.exports = { validate };
