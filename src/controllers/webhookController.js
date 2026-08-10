const shopifyService = require('../services/shopifyService');
const config = require('../config');
const { calculateSwedishPriceDetails } = require('../utils/priceCalculator');
const logger = require('../utils/logger');

/**
 * Handle product update webhooks from the master store
 */
async function handleProductUpdate(req, res) {
  const masterProduct = req.body;
  
  if (!masterProduct || !masterProduct.variants || masterProduct.variants.length === 0) {
    logger.logWarning('Master product has no variants. Skipping...');
    return res.status(200).send('Webhook Processed (No Variants)');
  }

  logger.logWebhookHeader(masterProduct.title || 'Product', masterProduct.id);

  const updatePromises = [];

  // Iterate over master product variants concurrently
  await Promise.all(
    masterProduct.variants.map(async (masterVariant) => {
      const masterSku = masterVariant.sku ? masterVariant.sku.trim() : null;
      const masterPrice = parseFloat(masterVariant.price);

      if (!masterSku) {
        logger.logWarning(`Master variant ID ${masterVariant.id} has no SKU. Skipping...`);
        return;
      }

      if (isNaN(masterPrice)) {
        logger.logWarning(`Master variant SKU [${masterSku}] has invalid price (${masterVariant.price}). Skipping...`);
        return;
      }

      // 1. Find variant in child store strictly using SKU only
      const childVariant = await shopifyService.getChildVariantBySku(masterSku);

      if (!childVariant) {
        logger.logWarning(`Variant with SKU [${masterSku}] not found in Child Store. Skipping...`);
        return;
      }

      // 2. Calculate expected price details (Base price & Rounding increase)
      const { basePrice, finalPrice: expectedChildPrice, roundingDifference } = calculateSwedishPriceDetails(masterPrice, config.priceMultiplier);
      const currentChildPrice = parseFloat(childVariant.price);
      const isAlreadyUpdated = Math.abs(currentChildPrice - expectedChildPrice) < 0.001;

      // 3. Log calculation & action details card
      logger.logVariantCalculation({
        sku: masterSku,
        masterPrice,
        multiplier: config.priceMultiplier,
        basePrice,
        roundingDifference,
        expectedChildPrice,
        currentChildPrice,
        isAlreadyUpdated
      });

      // 4. Queue price update if needed
      if (!isAlreadyUpdated) {
        updatePromises.push(shopifyService.updateChildVariantPrice(childVariant.id, expectedChildPrice));
      }
    })
  );

  // Execute all updates concurrently in parallel
  if (updatePromises.length > 0) {
    await Promise.all(updatePromises);
    logger.logBatchSummary(updatePromises.length);
  } else {
    logger.logBatchSummary(0);
  }

  res.status(200).send('Webhook Processed Successfully');
}

module.exports = {
  handleProductUpdate
};

