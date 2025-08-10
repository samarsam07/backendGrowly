const express = require('express');
const nodemailer = require('nodemailer');
const Lead = require('../models/Lead');
const {
  validateLead,
  handleValidationErrors,
  sanitizeInput,
  validateRateLimit
} = require('../middleware/validation');

const router = express.Router();

// Apply rate limiting and validation middleware
router.post('/submit', 
  validateRateLimit(3, 15 * 60 * 1000), // 3 requests per 15 minutes
  sanitizeInput,
  validateLead,
  handleValidationErrors,
  async (req, res) => {
    try {
      const { name, email, phone, businessType, message } = req.body;

      // Create new lead
      const newLead = new Lead({
        name,
        email,
        phone,
        businessType,
        message
      });

      await newLead.save();

      res.status(201).json({
        success: true,
        message: 'Demo request submitted successfully!',
        data: {
          id: newLead._id,
          submittedAt: newLead.createdAt
        }
      });

    } catch (error) {
      console.error('Error submitting lead:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to submit demo request. Please try again.',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

module.exports = router;
