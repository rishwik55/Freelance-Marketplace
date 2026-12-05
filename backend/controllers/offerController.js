const Offer = require('../models/Offer');
const Project = require('../models/Project');
const Agreement = require('../models/Agreement');
const createNotification = require('../utils/createNotification');

// Helper: sanitize ObjectId string
const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id));

/**
 * POST /api/offers
 * Freelancer submits an offer for an open project.
 */
const createOffer = async (req, res) => {
  try {
    const { projectId, proposedPrice, proposedDeliveryTime, proposalMessage } = req.body;

    // 1. Validate projectId format
    if (!projectId || !isValidObjectId(projectId)) {
      return res.status(400).json({ message: 'Invalid or missing project ID.' });
    }

    const sanitizedProjectId = String(projectId);
    const sanitizedMessage = proposalMessage ? String(proposalMessage).trim() : '';
    const parsedPrice = Number(proposedPrice);
    const parsedDelivery = Number(proposedDeliveryTime);

    if (!sanitizedMessage || sanitizedMessage.length < 10) {
      return res.status(400).json({ message: 'Proposal message is required and must be at least 10 characters.' });
    }
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      return res.status(400).json({ message: 'Proposed price must be a valid positive number.' });
    }
    if (isNaN(parsedDelivery) || parsedDelivery <= 0) {
      return res.status(400).json({ message: 'Proposed delivery time must be a valid positive number of days.' });
    }

    // 2. Load the project
    const project = await Project.findById(sanitizedProjectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    // 3. Project must be open
    if (project.status !== 'open') {
      return res.status(400).json({ message: 'This project is no longer open for offers.' });
    }

    // 4. Freelancer cannot offer on their own project (even if roles differ)
    if (project.client.toString() === req.user._id.toString()) {
      return res.status(403).json({ message: 'You cannot submit an offer on your own project.' });
    }

    // 5. One pending offer per freelancer per project
    const existingOffer = await Offer.findOne({
      project: sanitizedProjectId,
      freelancer: req.user._id,
      status: 'pending'
    });
    if (existingOffer) {
      return res.status(409).json({ message: 'You already have a pending offer for this project. Withdraw it before resubmitting.' });
    }

    // 6. Create the offer
    const offer = new Offer({
      project: sanitizedProjectId,
      freelancer: req.user._id,
      proposedPrice: parsedPrice,
      proposedDeliveryTime: parsedDelivery,
      proposalMessage: sanitizedMessage,
      status: 'pending'
    });
    await offer.save();
    await offer.populate('freelancer', 'name email role');
    await offer.populate('project', 'title');

    // Notify project client about new proposal
    await createNotification({
      recipient: project.client,
      type: 'proposal_submitted',
      message: `New proposal submitted by ${req.user.name || 'a freelancer'} for your project: "${project.title}".`,
      link: `/client/projects/${project._id}/offers`
    });

    return res.status(201).json({ message: 'Offer submitted successfully.', offer });
  } catch (error) {
    console.error('createOffer Error:', error);
    return res.status(500).json({ message: error.message || 'Server error while creating offer.' });
  }
};

/**
 * GET /api/offers/project/:projectId
 * Client retrieves all offers for their project.
 */
const getOffersForProject = async (req, res) => {
  try {
    const projectId = String(req.params.projectId);
    if (!isValidObjectId(projectId)) {
      return res.status(400).json({ message: 'Invalid project ID format.' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    // Only the project's client may view these offers
    if (project.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: You do not own this project.' });
    }

    const offers = await Offer.find({ project: projectId })
      .populate('freelancer', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({ offers, count: offers.length });
  } catch (error) {
    console.error('getOffersForProject Error:', error);
    return res.status(500).json({ message: 'Server error while fetching offers.' });
  }
};

/**
 * GET /api/offers/my
 * Freelancer retrieves their own submitted offers.
 */
const getMyOffers = async (req, res) => {
  try {
    const offers = await Offer.find({ freelancer: req.user._id })
      .populate('project', 'title category budget deadline status')
      .sort({ createdAt: -1 });

    return res.status(200).json({ offers, count: offers.length });
  } catch (error) {
    console.error('getMyOffers Error:', error);
    return res.status(500).json({ message: 'Server error while fetching your offers.' });
  }
};

/**
 * GET /api/offers/:id
 * Get a single offer. Accessible by the offer's freelancer or the project's client.
 */
const getOfferById = async (req, res) => {
  try {
    const offerId = String(req.params.id);
    if (!isValidObjectId(offerId)) {
      return res.status(400).json({ message: 'Invalid offer ID format.' });
    }

    const offer = await Offer.findById(offerId)
      .populate('freelancer', 'name email role')
      .populate('project', 'title category budget deadline status client');

    if (!offer) {
      return res.status(404).json({ message: 'Offer not found.' });
    }

    const userId = req.user._id.toString();
    const isFreelancer = offer.freelancer._id.toString() === userId;
    const isProjectClient = offer.project.client.toString() === userId;
    const isAdmin = req.user.role === 'admin';

    if (!isFreelancer && !isProjectClient && !isAdmin) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this offer.' });
    }

    return res.status(200).json({ offer });
  } catch (error) {
    console.error('getOfferById Error:', error);
    return res.status(500).json({ message: 'Server error while fetching offer.' });
  }
};

/**
 * PATCH /api/offers/:id/accept
 * Client accepts an offer. Rejects all other pending offers for the same project.
 * Also marks the project as closed.
 */
const acceptOffer = async (req, res) => {
  try {
    const offerId = String(req.params.id);
    if (!isValidObjectId(offerId)) {
      return res.status(400).json({ message: 'Invalid offer ID format.' });
    }

    const offer = await Offer.findById(offerId).populate('project');
    if (!offer) {
      return res.status(404).json({ message: 'Offer not found.' });
    }

    const project = offer.project;

    // Must be the client who owns this project
    if (project.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: You do not own this project.' });
    }

    // Offer must be pending
    if (offer.status !== 'pending') {
      return res.status(400).json({ message: `Cannot accept an offer with status "${offer.status}".` });
    }

    // Project must still be open
    if (project.status !== 'open') {
      return res.status(400).json({ message: 'This project is no longer open.' });
    }

    // 1. Accept this offer
    offer.status = 'accepted';
    await offer.save();

    // 2. Reject all other pending offers for this project
    await Offer.updateMany(
      { project: project._id, _id: { $ne: offer._id }, status: 'pending' },
      { $set: { status: 'rejected' } }
    );

    // 3. Close the project
    project.status = 'closed';
    await project.save();

    // 4. Create frozen Agreement from accepted offer + project scope
    let agreement = null;
    try {
      agreement = new Agreement({
        project: project._id,
        offer: offer._id,
        client: project.client,
        freelancer: offer.freelancer,
        agreedPrice: offer.proposedPrice,
        agreedDeliveryTime: offer.proposedDeliveryTime,
        title: project.title,
        description: project.description,
        category: project.category,
        requiredSkills: project.requiredSkills || [],
        requirements: project.requirements || [],
        status: 'active'
      });
      await agreement.save();
    } catch (agreementError) {
      // Rollback: revert offer + project + other offers to prevent inconsistent state
      console.error('Agreement creation failed, rolling back:', agreementError);
      offer.status = 'pending';
      await offer.save();
      project.status = 'open';
      await project.save();
      await Offer.updateMany(
        { project: project._id, _id: { $ne: offer._id }, status: 'rejected' },
        { $set: { status: 'pending' } }
      );
      return res.status(500).json({ message: 'Failed to create agreement. Acceptance has been rolled back.' });
    }

    await offer.populate('freelancer', 'name email role');

    // Notify freelancer that their offer was accepted and agreement created
    await createNotification({
      recipient: offer.freelancer._id || offer.freelancer,
      type: 'offer_accepted',
      message: `Congratulations! Your offer for project "${project.title}" was accepted. Agreement #${agreement._id.toString().slice(-6)} has been created.`,
      link: `/agreements/${agreement._id}`
    });

    return res.status(200).json({
      message: 'Offer accepted. Agreement created. Project is now closed and all other pending offers have been rejected.',
      offer,
      agreement
    });
  } catch (error) {
    console.error('acceptOffer Error:', error);
    return res.status(500).json({ message: 'Server error while accepting offer.' });
  }
};

/**
 * PATCH /api/offers/:id/reject
 * Client rejects a specific pending offer.
 */
const rejectOffer = async (req, res) => {
  try {
    const offerId = String(req.params.id);
    if (!isValidObjectId(offerId)) {
      return res.status(400).json({ message: 'Invalid offer ID format.' });
    }

    const offer = await Offer.findById(offerId).populate('project', 'client status');
    if (!offer) {
      return res.status(404).json({ message: 'Offer not found.' });
    }

    // Must be the project's client
    if (offer.project.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: You do not own this project.' });
    }

    if (offer.status !== 'pending') {
      return res.status(400).json({ message: `Cannot reject an offer with status "${offer.status}".` });
    }

    offer.status = 'rejected';
    await offer.save();

    return res.status(200).json({ message: 'Offer rejected.', offer });
  } catch (error) {
    console.error('rejectOffer Error:', error);
    return res.status(500).json({ message: 'Server error while rejecting offer.' });
  }
};

/**
 * PATCH /api/offers/:id/withdraw
 * Freelancer withdraws their own pending offer.
 */
const withdrawOffer = async (req, res) => {
  try {
    const offerId = String(req.params.id);
    if (!isValidObjectId(offerId)) {
      return res.status(400).json({ message: 'Invalid offer ID format.' });
    }

    const offer = await Offer.findById(offerId);
    if (!offer) {
      return res.status(404).json({ message: 'Offer not found.' });
    }

    // Must be the freelancer who created it
    if (offer.freelancer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: You did not create this offer.' });
    }

    if (offer.status !== 'pending') {
      return res.status(400).json({ message: `Cannot withdraw an offer with status "${offer.status}".` });
    }

    offer.status = 'withdrawn';
    await offer.save();

    return res.status(200).json({ message: 'Offer withdrawn successfully.', offer });
  } catch (error) {
    console.error('withdrawOffer Error:', error);
    return res.status(500).json({ message: 'Server error while withdrawing offer.' });
  }
};

module.exports = {
  createOffer,
  getOffersForProject,
  getMyOffers,
  getOfferById,
  acceptOffer,
  rejectOffer,
  withdrawOffer
};
