const express = require('express');
const router = express.Router();
const {
  createProject,
  getProjects,
  getMyProjects,
  getProjectById,
  updateProject,
  deleteProject
} = require('../controllers/projectController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Public/Authenticated list and details
router.get('/', verifyToken, getProjects);
router.get('/my', verifyToken, requireRole(['client']), getMyProjects);
router.get('/:id', verifyToken, getProjectById);

// Client-only management
router.post('/', verifyToken, requireRole(['client']), createProject);
router.put('/:id', verifyToken, requireRole(['client']), updateProject);
router.delete('/:id', verifyToken, requireRole(['client']), deleteProject);

module.exports = router;
