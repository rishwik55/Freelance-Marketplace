const { generateJobDescription } = require('../services/aiService');

/**
 * Handle AI Job Description Generation request
 */
const generateDescription = async (req, res) => {
  try {
    const { category, idea, features, budget, deadline } = req.body;

    // 1. Validate fields present
    if (!category || !idea || !features || !budget || !deadline) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing inputs. category, idea, features, budget, and deadline are required.'
      });
    }

    // 2. Sanitize inputs to prevent NoSQL operator passing
    const sanitizedCategory = String(category).trim();
    const sanitizedIdea = String(idea).trim();
    const sanitizedFeatures = String(features).trim();
    const sanitizedBudget = Number(budget);
    const sanitizedDeadline = String(deadline).trim();

    if (isNaN(sanitizedBudget) || sanitizedBudget <= 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Budget must be a valid positive number.'
      });
    }

    // 3. Call AI service
    const generated = await generateJobDescription({
      category: sanitizedCategory,
      idea: sanitizedIdea,
      features: sanitizedFeatures,
      budget: sanitizedBudget,
      deadline: sanitizedDeadline
    });

    return res.status(200).json({
      status: 'success',
      data: generated
    });

  } catch (error) {
    console.error('aiController Error:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || 'An error occurred during AI content generation.'
    });
  }
};

module.exports = {
  generateDescription
};
