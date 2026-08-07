const shopifyService = require('../services/shopifyService');
const config = require('../config');

/**
 * Handle product update webhooks from the master store
 */
async function handleProductUpdate(req, res) {
  const masterProduct = req.body;
  console.log(`\n📦 Webhook received for Master Product: "${masterProduct.title}" (ID: ${masterProduct.id})`);

  if (!masterProduct || !masterProduct.variants || masterProduct.variants.length === 0) {
    console.log(`⚠️ Master product has no variants. Skipping...`);
    return res.status(200).send('Webhook Processed (No Variants)');
  }

  const updatePromises = [];

  // Iterate over master product variants concurrently
  await Promise.all(
    masterProduct.variants.map(async (masterVariant) => {
      const masterSku = masterVariant.sku ? masterVariant.sku.trim() : null;
      const masterPrice = parseFloat(masterVariant.price);

      if (!masterSku) {
        console.log(`⚠️ Master variant ID ${masterVariant.id} has no SKU. Skipping SKU lookup...`);
        return;
      }

      if (isNaN(masterPrice)) {
        console.log(`⚠️ Master variant SKU [${masterSku}] has invalid price (${masterVariant.price}). Skipping...`);
        return;
      }

      // 1. Find variant in child store strictly using SKU only
      const childVariant = await shopifyService.getChildVariantBySku(masterSku);

      if (!childVariant) {
        console.log(`⚠️ Variant with SKU [${masterSku}] not found in Child Store. Skipping...`);
        return;
      }

      // 2. Calculate expected price for Child Store
      const expectedChildPrice = parseFloat((masterPrice * config.priceMultiplier).toFixed(2));
      const currentChildPrice = parseFloat(childVariant.price);

      // 3. Check if Child Store price is ALREADY updated to expected price
      if (Math.abs(currentChildPrice - expectedChildPrice) < 0.001) {
        console.log(`⏩ [SKU: ${masterSku}] Price in Child Store ($${currentChildPrice.toFixed(2)}) is ALREADY updated to expected price ($${expectedChildPrice.toFixed(2)} = Master $${masterPrice.toFixed(2)} * ${config.priceMultiplier}). SKIPPING UPDATE.`);
        return;
      }

      // 4. Price update needed
      console.log(`🔄 [SKU: ${masterSku}] Updating Child Store Price from $${currentChildPrice.toFixed(2)} to $${expectedChildPrice.toFixed(2)} (Master: $${masterPrice.toFixed(2)} * ${config.priceMultiplier})`);
      updatePromises.push(shopifyService.updateChildVariantPrice(childVariant.id, expectedChildPrice));
    })
  );

  // Execute all updates concurrently in parallel
  if (updatePromises.length > 0) {
    await Promise.all(updatePromises);
    console.log(`⚡ Successfully updated ${updatePromises.length} variant price(s) in Child Store!`);
  } else {
    console.log(`ℹ️ No variant price updates were necessary.`);
  }

  res.status(200).send('Webhook Processed Successfully');
}

module.exports = {
  handleProductUpdate
};

