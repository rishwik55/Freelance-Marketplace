const Project = require('../models/Project');
const Agreement = require('../models/Agreement');
const Order = require('../models/Order');

/**
 * Create a new project (Client only)
 */
const createProject = async (req, res) => {
  try {
    const { title, description, category, requiredSkills, requirements, budget, deadline } = req.body;

    // 1. Validate fields present
    if (!title || !description || !category || !budget || !deadline) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing fields. Title, description, category, budget, and deadline are required.'
      });
    }

    // 2. Sanitize and validate inputs to prevent NoSQL operator injection
    const sanitizedTitle = String(title).trim();
    const sanitizedDescription = String(description).trim();
    const sanitizedCategory = String(category).trim();
    const sanitizedBudget = Number(budget);
    const parsedDeadline = new Date(deadline);

    if (isNaN(sanitizedBudget) || sanitizedBudget <= 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Budget must be a valid positive number.'
      });
    }

    if (isNaN(parsedDeadline.getTime()) || parsedDeadline <= new Date()) {
      return res.status(400).json({
        status: 'error',
        message: 'Deadline must be a valid future date.'
      });
    }

    // Ensure skills and requirements are arrays of strings
    let sanitizedSkills = [];
    if (requiredSkills) {
      if (Array.isArray(requiredSkills)) {
        sanitizedSkills = requiredSkills.map(s => String(s).trim()).filter(Boolean);
      } else if (typeof requiredSkills === 'string') {
        sanitizedSkills = requiredSkills.split(',').map(s => s.trim()).filter(Boolean);
      }
    }

    let sanitizedRequirements = [];
    if (requirements) {
      if (Array.isArray(requirements)) {
        sanitizedRequirements = requirements.map(r => String(r).trim()).filter(Boolean);
      } else if (typeof requirements === 'string') {
        sanitizedRequirements = requirements.split('\n').map(r => r.trim()).filter(Boolean);
      }
    }

    // 3. Create Project
    const project = new Project({
      client: req.user._id, // Set client from decoded JWT
      title: sanitizedTitle,
      description: sanitizedDescription,
      category: sanitizedCategory,
      requiredSkills: sanitizedSkills,
      requirements: sanitizedRequirements,
      budget: sanitizedBudget,
      deadline: parsedDeadline,
      status: 'open'
    });

    await project.save();

    return res.status(201).json({
      status: 'success',
      message: 'Project posted successfully',
      project
    });

  } catch (error) {
    console.error('createProject Error:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || 'An error occurred while creating project.'
    });
  }
};

/**
 * List all open projects (Publicly viewable by authenticated users)
 */
const getProjects = async (req, res) => {
  try {
    // Return all open projects, sorted by creation date (newest first)
    const projects = await Project.find({ status: 'open' })
      .populate('client', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      status: 'success',
      count: projects.length,
      projects
    });
  } catch (error) {
    console.error('getProjects Error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'An error occurred while fetching projects.'
    });
  }
};

/**
 * Get projects owned by the currently logged-in Client
 */
const getMyProjects = async (req, res) => {
  try {
    const projects = await Project.find({ client: req.user._id }).sort({ createdAt: -1 }).lean();
    const projectIds = projects.map((p) => p._id);

    let contractedSet = new Set();
    if (projectIds.length > 0) {
      const [agreementProjects, orderProjects] = await Promise.all([
        Agreement.find({ project: { $in: projectIds } }).distinct('project'),
        Order.find({ project: { $in: projectIds } }).distinct('project')
      ]);
      contractedSet = new Set([
        ...agreementProjects.map((id) => id.toString()),
        ...orderProjects.map((id) => id.toString())
      ]);
    }

    const enrichedProjects = projects.map((p) => ({
      ...p,
      hasActiveContract: contractedSet.has(p._id.toString())
    }));

    return res.status(200).json({
      status: 'success',
      count: enrichedProjects.length,
      projects: enrichedProjects
    });
  } catch (error) {
    console.error('getMyProjects Error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'An error occurred while fetching your projects.'
    });
  }
};

/**
 * Retrieve a specific project by ID (Authenticated users only)
 */
const getProjectById = async (req, res) => {
  try {
    // Sanitize search ID to prevent raw operator inclusion
    const projectId = String(req.params.id);
    if (!projectId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid project ID format.'
      });
    }

    const project = await Project.findById(projectId).populate('client', 'name email');

    if (!project) {
      return res.status(404).json({
        status: 'error',
        message: 'Project not found.'
      });
    }

    return res.status(200).json({
      status: 'success',
      project
    });
  } catch (error) {
    console.error('getProjectById Error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'An error occurred while retrieving project.'
    });
  }
};

/**
 * Update project (Owner only)
 */
const updateProject = async (req, res) => {
  try {
    const projectId = String(req.params.id);
    if (!projectId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid project ID format.'
      });
    }

    const { title, description, category, requiredSkills, requirements, budget, deadline, status } = req.body;

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        status: 'error',
        message: 'Project not found.'
      });
    }

    // Backend Ownership Gate: Verify project client matches authenticated user
    if (project.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        status: 'error',
        message: 'Forbidden: You do not own this project.'
      });
    }

    // Sanitize and check inputs
    if (title !== undefined) project.title = String(title).trim();
    if (description !== undefined) project.description = String(description).trim();
    if (category !== undefined) project.category = String(category).trim();
    
    if (budget !== undefined) {
      const parsedBudget = Number(budget);
      if (isNaN(parsedBudget) || parsedBudget <= 0) {
        return res.status(400).json({
          status: 'error',
          message: 'Budget must be a valid positive number.'
        });
      }
      project.budget = parsedBudget;
    }

    if (deadline !== undefined) {
      const parsedDeadline = new Date(deadline);
      if (isNaN(parsedDeadline.getTime()) || parsedDeadline <= new Date()) {
        return res.status(400).json({
          status: 'error',
          message: 'Deadline must be a valid future date.'
        });
      }
      project.deadline = parsedDeadline;
    }

    if (requiredSkills !== undefined) {
      if (Array.isArray(requiredSkills)) {
        project.requiredSkills = requiredSkills.map(s => String(s).trim()).filter(Boolean);
      } else if (typeof requiredSkills === 'string') {
        project.requiredSkills = requiredSkills.split(',').map(s => s.trim()).filter(Boolean);
      }
    }

    if (requirements !== undefined) {
      if (Array.isArray(requirements)) {
        project.requirements = requirements.map(r => String(r).trim()).filter(Boolean);
      } else if (typeof requirements === 'string') {
        project.requirements = requirements.split('\n').map(r => r.trim()).filter(Boolean);
      }
    }

    if (status !== undefined) {
      const sanitizedStatus = String(status).trim().toLowerCase();
      if (!['open', 'closed'].includes(sanitizedStatus)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid status. Status must be open or closed.'
        });
      }
      project.status = sanitizedStatus;
    }

    await project.save();

    return res.status(200).json({
      status: 'success',
      message: 'Project updated successfully',
      project
    });

  } catch (error) {
    console.error('updateProject Error:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || 'An error occurred while updating project.'
    });
  }
};

/**
 * Delete project (Owner only)
 */
const deleteProject = async (req, res) => {
  try {
    const projectId = String(req.params.id);
    if (!projectId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid project ID format.'
      });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        status: 'error',
        message: 'Project not found.'
      });
    }

    // Backend Ownership Gate
    if (project.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        status: 'error',
        message: 'Forbidden: You do not own this project.'
      });
    }

    const [linkedAgreement, linkedOrder] = await Promise.all([
      Agreement.exists({ project: project._id }),
      Order.exists({ project: project._id })
    ]);

    if (linkedAgreement || linkedOrder) {
      return res.status(409).json({
        status: 'error',
        message: 'Cannot delete this project because it is linked to an existing agreement or order.'
      });
    }

    await Project.deleteOne({ _id: project._id });

    return res.status(200).json({
      status: 'success',
      message: 'Project deleted successfully'
    });
  } catch (error) {
    console.error('deleteProject Error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'An error occurred while deleting project.'
    });
  }
};

module.exports = {
  createProject,
  getProjects,
  getMyProjects,
  getProjectById,
  updateProject,
  deleteProject
};
