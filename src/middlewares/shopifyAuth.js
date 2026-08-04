const crypto = require('crypto');
const config = require('../config');

/**
 * Middleware to verify Shopify webhook HMAC signature
 */
function verifyShopifyWebhook(req, res, next) {
  const hmacHeader = req.get('X-Shopify-Hmac-Sha256');
  const secret = config.masterStoreWebhookSecret;

  if (!hmacHeader || !secret) {
    return res.status(401).send('Unauthorized: Missing HMAC header or secret');
  }

  const generatedHash = crypto
    .createHmac('sha256', secret)
    .update(req.rawBody, 'utf8')
    .digest('base64');

  if (generatedHash !== hmacHeader) {
    return res.status(401).send('Unauthorized: Signature mismatch');
  }

  next();
}

module.exports = {
  verifyShopifyWebhook
};
