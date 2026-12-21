const express = require('express');
const { getDashboardStats, getRevenueReport } = require('../controllers/reportController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.use(authorizeRoles('admin', 'restaurant_manager', 'receptionist'));

router.get('/dashboard', getDashboardStats);
router.get('/revenue', getRevenueReport);

module.exports = router;
