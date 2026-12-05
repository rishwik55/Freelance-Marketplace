const express = require('express');
const router = express.Router();
const {
  createOffer,
  getOffersForProject,
  getMyOffers,
  getOfferById,
  acceptOffer,
  rejectOffer,
  withdrawOffer
} = require('../controllers/offerController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// NOTE: /my and /project/:projectId must come BEFORE /:id to avoid
// Express matching "my" or "project" as an :id parameter.
router.get('/my', verifyToken, requireRole(['freelancer']), getMyOffers);
router.get('/project/:projectId', verifyToken, requireRole(['client', 'admin']), getOffersForProject);
router.get('/:id', verifyToken, getOfferById);

router.post('/', verifyToken, requireRole(['freelancer']), createOffer);

router.patch('/:id/accept', verifyToken, requireRole(['client']), acceptOffer);
router.patch('/:id/reject', verifyToken, requireRole(['client']), rejectOffer);
router.patch('/:id/withdraw', verifyToken, requireRole(['freelancer']), withdrawOffer);

module.exports = router;
