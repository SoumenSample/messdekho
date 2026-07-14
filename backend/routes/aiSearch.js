// ============================================
// AI SEARCH ROUTE
// ============================================

const express = require('express');
const router = express.Router();

const aiSearchController = require('../controllers/aiSearchController');

// GET /api/pg/ai-search - Search PGs for AI assistant (public, no auth required)
router.get('/ai-search', aiSearchController.searchPGsForAI);

module.exports = router;
