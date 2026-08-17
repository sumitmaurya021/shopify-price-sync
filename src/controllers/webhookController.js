const shopifyService = require('../services/shopifyService');
const config = require('../config');
const { calculateSwedishPriceDetails, calculateSwedishPrice } = require('../utils/priceCalculator');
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
      const masterCompareAtPrice = (masterVariant.compare_at_price !== null && masterVariant.compare_at_price !== undefined && masterVariant.compare_at_price !== '')
        ? parseFloat(masterVariant.compare_at_price)
        : null;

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

      // 2. Calculate expected prices for Child Store (Swedish store)
      const { basePrice, finalPrice: expectedChildPrice, roundingDifference } = calculateSwedishPriceDetails(masterPrice, config.priceMultiplier);
      const expectedChildCompareAtPrice = (masterCompareAtPrice !== null && !isNaN(masterCompareAtPrice))
        ? calculateSwedishPrice(masterCompareAtPrice, config.priceMultiplier)
        : null;

      const currentChildPrice = childVariant.price ? parseFloat(childVariant.price) : null;
      const currentChildCompareAtPrice = (childVariant.compareAtPrice !== null && childVariant.compareAtPrice !== undefined && childVariant.compareAtPrice !== '')
        ? parseFloat(childVariant.compareAtPrice)
        : null;

      // 3. Check if both Price and Regular/CompareAtPrice are already up to date
      const isPriceSame = currentChildPrice !== null && Math.abs(currentChildPrice - expectedChildPrice) < 0.001;
      const isCompareAtPriceSame = (
        (expectedChildCompareAtPrice === null && currentChildCompareAtPrice === null) ||
        (expectedChildCompareAtPrice !== null && currentChildCompareAtPrice !== null && Math.abs(currentChildCompareAtPrice - expectedChildCompareAtPrice) < 0.001)
      );

      const isAlreadyUpdated = isPriceSame && isCompareAtPriceSame;

      // 4. Log calculation & action details card
      logger.logVariantCalculation({
        sku: masterSku,
        masterPrice,
        multiplier: config.priceMultiplier,
        basePrice,
        roundingDifference,
        expectedChildPrice,
        currentChildPrice: currentChildPrice || 0,
        isAlreadyUpdated
      });

      // 5. Queue update if needed
      if (!isAlreadyUpdated) {
        updatePromises.push(shopifyService.updateChildVariantPrice(childVariant.id, expectedChildPrice, expectedChildCompareAtPrice));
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
