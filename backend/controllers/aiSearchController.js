// ============================================
// AI SEARCH CONTROLLER
// Provides PG data for AI assistant
// ============================================

const { PG } = require('../models');

// ============================================
// SEARCH PGs FOR AI ASSISTANT
// GET /api/pg/ai-search?city=Kolkata&maxPrice=8000&limit=10
// ============================================
exports.searchPGsForAI = async (req, res, next) => {
  try {
    const { city, maxPrice, minPrice, type, occupancy, facility, limit = 10 } = req.query;

    // Build filter - only approved and active PGs
    const filter = { isApproved: true, isActive: true };

    // City filter (case-insensitive)
    if (city) {
      filter.city = { $regex: city, $options: 'i' };
    }

    // Price filters
    if (maxPrice) {
      filter.price = { ...filter.price, $lte: Number(maxPrice) };
    }
    if (minPrice) {
      filter.price = { ...filter.price, $gte: Number(minPrice) };
    }

    // Type filter
    if (type) {
      filter.type = type;
    }

    // Occupancy filter
    if (occupancy) {
      filter.occupancy = occupancy;
    }

    // Facility filter
    if (facility) {
      filter.facilities = { $in: facility.split(',') };
    }

    // Get PGs with selected fields only (lightweight response)
    const pgs = await PG.find(filter)
      .select('title price city location type occupancy facilities roomsAvailable description')
      .limit(Math.min(parseInt(limit), 20))
      .sort({ price: 1 });

    // Format response for AI consumption
    const formattedPGs = pgs.map(pg => ({
      id: pg._id,
      name: pg.title,
      price: pg.price,
      city: pg.city,
      area: pg.location,
      type: pg.type,
      occupancy: pg.occupancy,
      facilities: pg.facilities,
      roomsAvailable: pg.roomsAvailable,
      description: pg.description?.substring(0, 150)
    }));

    res.status(200).json({
      status: 'success',
      count: formattedPGs.length,
      data: formattedPGs
    });

  } catch (error) {
    next(error);
  }
};
