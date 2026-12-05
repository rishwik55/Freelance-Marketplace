const express = require('express');
const router = express.Router();
const {
  createGig,
  getGigs,
  getMyGigs,
  getGigById,
  updateGig,
  deleteGig,
  toggleGigStatus
} = require('../controllers/gigController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Public/Authenticated browsing routes
router.get('/', verifyToken, getGigs);
router.get('/my', verifyToken, requireRole(['freelancer']), getMyGigs);
router.get('/:id', verifyToken, getGigById);

// Freelancer management routes
router.post('/', verifyToken, requireRole(['freelancer']), createGig);
router.put('/:id', verifyToken, requireRole(['freelancer']), updateGig);
router.delete('/:id', verifyToken, requireRole(['freelancer']), deleteGig);
router.patch('/:id/status', verifyToken, requireRole(['freelancer']), toggleGigStatus);

module.exports = router;
