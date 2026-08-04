require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  priceMultiplier: parseFloat(process.env.PRICE_MULTIPLIER) || 1.70,
  masterStoreWebhookSecret: process.env.MASTER_STORE_WEBHOOK_SECRET,
  childStoreUrl: process.env.CHILD_STORE_URL,
  childStoreAccessToken: process.env.CHILD_STORE_ACCESS_TOKEN
};
