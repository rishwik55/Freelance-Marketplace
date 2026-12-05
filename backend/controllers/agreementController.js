const Agreement = require('../models/Agreement');
const Project = require('../models/Project');

// Helper: sanitize ObjectId string
const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id));

/**
 * GET /api/agreements/project/:projectId
 * Retrieve the agreement for a specific project.
 * Accessible by the project's client or the agreement's freelancer.
 */
const getAgreementByProject = async (req, res) => {
  try {
    const projectId = String(req.params.projectId);
    if (!isValidObjectId(projectId)) {
      return res.status(400).json({ message: 'Invalid project ID format.' });
    }

    const agreement = await Agreement.findOne({ project: projectId })
      .populate('project', 'title budget status')
      .populate('offer', 'proposedPrice proposedDeliveryTime proposalMessage status')
      .populate('client', 'name email')
      .populate('freelancer', 'name email');

    if (!agreement) {
      return res.status(404).json({ message: 'No agreement found for this project.' });
    }

    // Access control: only client, freelancer, or admin
    const userId = req.user._id.toString();
    const isClient = agreement.client._id.toString() === userId;
    const isFreelancer = agreement.freelancer._id.toString() === userId;
    const isAdmin = req.user.role === 'admin';

    if (!isClient && !isFreelancer && !isAdmin) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this agreement.' });
    }

    return res.status(200).json({ agreement });
  } catch (error) {
    console.error('getAgreementByProject Error:', error);
    return res.status(500).json({ message: 'Server error while fetching agreement.' });
  }
};

/**
 * GET /api/agreements/:id
 * Retrieve a single agreement by its ID.
 * Accessible by the agreement's client, freelancer, or admin.
 */
const getAgreementById = async (req, res) => {
  try {
    const agreementId = String(req.params.id);
    if (!isValidObjectId(agreementId)) {
      return res.status(400).json({ message: 'Invalid agreement ID format.' });
    }

    const agreement = await Agreement.findById(agreementId)
      .populate('project', 'title budget status deadline')
      .populate('offer', 'proposedPrice proposedDeliveryTime proposalMessage status')
      .populate('client', 'name email')
      .populate('freelancer', 'name email');

    if (!agreement) {
      return res.status(404).json({ message: 'Agreement not found.' });
    }

    const userId = req.user._id.toString();
    const isClient = agreement.client._id.toString() === userId;
    const isFreelancer = agreement.freelancer._id.toString() === userId;
    const isAdmin = req.user.role === 'admin';

    if (!isClient && !isFreelancer && !isAdmin) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this agreement.' });
    }

    return res.status(200).json({ agreement });
  } catch (error) {
    console.error('getAgreementById Error:', error);
    return res.status(500).json({ message: 'Server error while fetching agreement.' });
  }
};

/**
 * GET /api/agreements/my
 * Retrieve all agreements for the authenticated user (either as client or freelancer).
 */
const getMyAgreements = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    let query = {};
    if (role === 'client') {
      query.client = userId;
    } else if (role === 'freelancer') {
      query.freelancer = userId;
    } else if (role === 'admin') {
      // Admin sees all
    } else {
      return res.status(403).json({ message: 'Forbidden.' });
    }

    const agreements = await Agreement.find(query)
      .populate('project', 'title budget status')
      .populate('client', 'name email')
      .populate('freelancer', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({ agreements, count: agreements.length });
  } catch (error) {
    console.error('getMyAgreements Error:', error);
    return res.status(500).json({ message: 'Server error while fetching agreements.' });
  }
};

module.exports = {
  getAgreementByProject,
  getAgreementById,
  getMyAgreements
};
