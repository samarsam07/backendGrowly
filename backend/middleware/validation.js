const { body, validationResult } = require('express-validator');

// Lead form validation rules
const validateLead = [
  // Name validation
  body('name')
    .notEmpty()
    .withMessage('Name is required')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Name can only contain letters and spaces'),

  // Email validation
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .isLength({ max: 100 })
    .withMessage('Email must not exceed 100 characters'),

  // Phone validation
  body('phone')
    .notEmpty()
    .withMessage('Phone number is required')
    .trim()
    .matches(/^[\+]?[1-9][\d]{0,15}$/)
    .withMessage('Please provide a valid phone number'),

  // Business type validation
  body('businessType')
    .notEmpty()
    .withMessage('Business type is required')
    .isIn(['freelancer', 'coach', 'small-business', 'ecommerce', 'other'])
    .withMessage('Please select a valid business type'),

  // Message validation
  body('message')
    .notEmpty()
    .withMessage('Message is required')
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Message must be between 10 and 1000 characters')
];

// Middleware to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }))
    });
  }
  
  next();
};

// Sanitize input data
const sanitizeInput = (req, res, next) => {
  if (req.body) {
    // Remove any potential XSS attempts
    Object.keys(req.body).forEach(key => {
      if (typeof req.body[key] === 'string') {
        req.body[key] = req.body[key]
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove script tags
          .replace(/javascript:/gi, '') // Remove javascript: protocol
          .replace(/on\w+\s*=/gi, '') // Remove event handlers
          .trim();
      }
    });
  }
  next();
};

// Rate limiting validation helper
const validateRateLimit = (maxRequests = 5, windowMs = 15 * 60 * 1000) => {
  const requests = new Map();

  return (req, res, next) => {
    const clientIp = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    const windowStart = now - windowMs;

    // Clean old requests
    if (requests.has(clientIp)) {
      const clientRequests = requests.get(clientIp).filter(time => time > windowStart);
      requests.set(clientIp, clientRequests);
    }

    // Get current requests for this IP
    const clientRequests = requests.get(clientIp) || [];

    // Check if limit exceeded
    if (clientRequests.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again later.',
        retryAfter: Math.ceil(windowMs / 1000)
      });
    }

    // Add current request
    clientRequests.push(now);
    requests.set(clientIp, clientRequests);

    next();
  };
};

// Custom validation for business contact info
const validateBusinessInfo = [
  body('businessName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Business name must be between 2 and 100 characters'),

  body('website')
    .optional()
    .isURL({ require_protocol: true })
    .withMessage('Please provide a valid website URL'),

  body('industry')
    .optional()
    .isIn(['technology', 'healthcare', 'finance', 'education', 'retail', 'manufacturing', 'services', 'other'])
    .withMessage('Please select a valid industry'),

  body('companySize')
    .optional()
    .isIn(['1-10', '11-50', '51-200', '201-1000', '1000+'])
    .withMessage('Please select a valid company size')
];

module.exports = {
  validateLead,
  handleValidationErrors,
  sanitizeInput,
  validateRateLimit,
  validateBusinessInfo
};
