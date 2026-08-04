const express = require('express');
const router = express.Router();

const { verifyShopifyWebhook } = require('../middlewares/shopifyAuth');
const { handleProductUpdate } = require('../controllers/webhookController');

// Product Update Webhook Route
router.post('/products/update', verifyShopifyWebhook, handleProductUpdate);

module.exports = router;
