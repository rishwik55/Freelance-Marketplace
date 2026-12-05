const Gig = require('../models/Gig');

/**
 * Create a new Gig (Freelancer only)
 */
const createGig = async (req, res) => {
  try {
    const { title, description, category, skills, price, deliveryTime } = req.body;

    // 1. Validate fields present
    if (!title || !description || !category || !price || !deliveryTime) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing fields. Title, description, category, price, and delivery time are required.'
      });
    }

    // 2. Sanitize to prevent NoSQL operator injection
    const sanitizedTitle = String(title).trim();
    const sanitizedDescription = String(description).trim();
    const sanitizedCategory = String(category).trim();
    const sanitizedPrice = Number(price);
    const sanitizedDelivery = Number(deliveryTime);

    if (isNaN(sanitizedPrice) || sanitizedPrice <= 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Price must be a valid positive number.'
      });
    }

    if (isNaN(sanitizedDelivery) || sanitizedDelivery <= 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Delivery time must be a valid positive number representing days.'
      });
    }

    let sanitizedSkills = [];
    if (skills) {
      if (Array.isArray(skills)) {
        sanitizedSkills = skills.map(s => String(s).trim()).filter(Boolean);
      } else if (typeof skills === 'string') {
        sanitizedSkills = skills.split(',').map(s => s.trim()).filter(Boolean);
      }
    }

    // 3. Save Gig in Database
    const gig = new Gig({
      freelancer: req.user._id,
      title: sanitizedTitle,
      description: sanitizedDescription,
      category: sanitizedCategory,
      skills: sanitizedSkills,
      price: sanitizedPrice,
      deliveryTime: sanitizedDelivery,
      status: 'active'
    });

    await gig.save();

    return res.status(201).json({
      status: 'success',
      message: 'Gig created successfully',
      gig
    });

  } catch (error) {
    console.error('createGig Error:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || 'An error occurred while creating gig.'
    });
  }
};

/**
 * List Gigs with Search, Filter, Sort and Pagination (Public)
 */
const getGigs = async (req, res) => {
  try {
    const { search, category, minPrice, maxPrice, maxDeliveryDays, skills, sort, page, limit } = req.query;

    // Enforce matching only active gigs
    const dbQuery = { status: 'active' };

    // 1. Text Search with Regex escape protection
    if (search) {
      const searchStr = String(search).trim();
      const escapedSearch = searchStr.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
      const regex = new RegExp(escapedSearch, 'i');
      dbQuery.$or = [
        { title: regex },
        { description: regex },
        { category: regex },
        { skills: regex }
      ];
    }

    // 2. Exact match filters
    if (category) {
      dbQuery.category = String(category).trim();
    }

    if (skills) {
      const skillStr = String(skills).trim();
      // Use regex for case-insensitive partial matching (same escape sanitization as search)
      const escapedSkill = skillStr.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
      dbQuery.skills = { $regex: escapedSkill, $options: 'i' };
    }

    // 3. Range filters
    if (minPrice || maxPrice) {
      dbQuery.price = {};
      if (minPrice) {
        const parsedMin = Number(minPrice);
        if (!isNaN(parsedMin)) dbQuery.price.$gte = parsedMin;
      }
      if (maxPrice) {
        const parsedMax = Number(maxPrice);
        if (!isNaN(parsedMax)) dbQuery.price.$lte = parsedMax;
      }
    }

    if (maxDeliveryDays) {
      const parsedDays = Number(maxDeliveryDays);
      if (!isNaN(parsedDays)) {
        dbQuery.deliveryTime = { $lte: parsedDays };
      }
    }

    // 4. Sorting rules
    let dbSort = { createdAt: -1 }; // Default: Newest first
    if (sort) {
      const sortOption = String(sort).trim().toLowerCase();
      if (sortOption === 'price_asc') {
        dbSort = { price: 1 };
      } else if (sortOption === 'price_desc') {
        dbSort = { price: -1 };
      }
    }

    // 5. Pagination calculations
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;
    const skipNum = (pageNum - 1) * limitNum;

    const totalGigs = await Gig.countDocuments(dbQuery);
    const gigs = await Gig.find(dbQuery)
      .populate('freelancer', 'name email role')
      .sort(dbSort)
      .skip(skipNum)
      .limit(limitNum);

    const totalPages = Math.ceil(totalGigs / limitNum);

    return res.status(200).json({
      status: 'success',
      gigs,
      currentPage: pageNum,
      totalPages,
      totalGigs
    });

  } catch (error) {
    console.error('getGigs Error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'An error occurred while retrieving gigs.'
    });
  }
};

/**
 * Get Gigs belonging to currently logged-in Freelancer
 */
const getMyGigs = async (req, res) => {
  try {
    const gigs = await Gig.find({ freelancer: req.user._id }).sort({ createdAt: -1 });

    return res.status(200).json({
      status: 'success',
      count: gigs.length,
      gigs
    });
  } catch (error) {
    console.error('getMyGigs Error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'An error occurred while fetching your gigs.'
    });
  }
};

/**
 * Get details of a specific Gig by ID
 */
const getGigById = async (req, res) => {
  try {
    const gigId = String(req.params.id);
    if (!gigId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid Gig ID format.'
      });
    }

    const gig = await Gig.findById(gigId).populate('freelancer', 'name email role');
    if (!gig) {
      return res.status(404).json({
        status: 'error',
        message: 'Gig not found.'
      });
    }

    return res.status(200).json({
      status: 'success',
      gig
    });

  } catch (error) {
    console.error('getGigById Error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'An error occurred while fetching gig details.'
    });
  }
};

/**
 * Update Gig (Owner only)
 */
const updateGig = async (req, res) => {
  try {
    const gigId = String(req.params.id);
    if (!gigId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid Gig ID format.'
      });
    }

    const { title, description, category, skills, price, deliveryTime, status } = req.body;

    const gig = await Gig.findById(gigId);
    if (!gig) {
      return res.status(404).json({
        status: 'error',
        message: 'Gig not found.'
      });
    }

    // Backend Ownership Gate
    if (gig.freelancer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        status: 'error',
        message: 'Forbidden: You do not own this gig listing.'
      });
    }

    // Update validations and fields
    if (title !== undefined) gig.title = String(title).trim();
    if (description !== undefined) gig.description = String(description).trim();
    if (category !== undefined) gig.category = String(category).trim();

    if (price !== undefined) {
      const parsedPrice = Number(price);
      if (isNaN(parsedPrice) || parsedPrice <= 0) {
        return res.status(400).json({
          status: 'error',
          message: 'Price must be a valid positive number.'
        });
      }
      gig.price = parsedPrice;
    }

    if (deliveryTime !== undefined) {
      const parsedDelivery = Number(deliveryTime);
      if (isNaN(parsedDelivery) || parsedDelivery <= 0) {
        return res.status(400).json({
          status: 'error',
          message: 'Delivery time must be a valid positive number representing days.'
        });
      }
      gig.deliveryTime = parsedDelivery;
    }

    if (skills !== undefined) {
      if (Array.isArray(skills)) {
        gig.skills = skills.map(s => String(s).trim()).filter(Boolean);
      } else if (typeof skills === 'string') {
        gig.skills = skills.split(',').map(s => s.trim()).filter(Boolean);
      }
    }

    if (status !== undefined) {
      const sanitizedStatus = String(status).trim().toLowerCase();
      if (!['active', 'inactive'].includes(sanitizedStatus)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid status. Status must be active or inactive.'
        });
      }
      gig.status = sanitizedStatus;
    }

    await gig.save();

    return res.status(200).json({
      status: 'success',
      message: 'Gig updated successfully',
      gig
    });

  } catch (error) {
    console.error('updateGig Error:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || 'An error occurred while updating gig.'
    });
  }
};

/**
 * Delete Gig (Owner only)
 */
const deleteGig = async (req, res) => {
  try {
    const gigId = String(req.params.id);
    if (!gigId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid Gig ID format.'
      });
    }

    const gig = await Gig.findById(gigId);
    if (!gig) {
      return res.status(404).json({
        status: 'error',
        message: 'Gig not found.'
      });
    }

    // Backend Ownership Gate
    if (gig.freelancer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        status: 'error',
        message: 'Forbidden: You do not own this gig listing.'
      });
    }

    await Gig.deleteOne({ _id: gig._id });

    return res.status(200).json({
      status: 'success',
      message: 'Gig deleted successfully'
    });

  } catch (error) {
    console.error('deleteGig Error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'An error occurred while deleting gig.'
    });
  }
};

/**
 * Patch Gig Status (Owner only)
 */
const toggleGigStatus = async (req, res) => {
  try {
    const gigId = String(req.params.id);
    if (!gigId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid Gig ID format.'
      });
    }

    const { status } = req.body;
    if (!status) {
      return res.status(400).json({
        status: 'error',
        message: 'Status parameters are required.'
      });
    }

    const sanitizedStatus = String(status).trim().toLowerCase();
    if (!['active', 'inactive'].includes(sanitizedStatus)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid status. Status must be active or inactive.'
      });
    }

    const gig = await Gig.findById(gigId);
    if (!gig) {
      return res.status(404).json({
        status: 'error',
        message: 'Gig not found.'
      });
    }

    // Backend Ownership Gate
    if (gig.freelancer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        status: 'error',
        message: 'Forbidden: You do not own this gig listing.'
      });
    }

    gig.status = sanitizedStatus;
    await gig.save();

    return res.status(200).json({
      status: 'success',
      message: `Gig status set to ${sanitizedStatus}`,
      gig
    });

  } catch (error) {
    console.error('toggleGigStatus Error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'An error occurred while toggling status.'
    });
  }
};

module.exports = {
  createGig,
  getGigs,
  getMyGigs,
  getGigById,
  updateGig,
  deleteGig,
  toggleGigStatus
};
