const shopifyService = require('../services/shopifyService');
const config = require('../config');

/**
 * Handle product update webhooks from the master store
 */
async function handleProductUpdate(req, res) {
  const masterProduct = req.body;
  const handle = masterProduct.handle;
  console.log(`\n📦 Webhook received for Master Product: ${masterProduct.title} (Handle: ${handle})`);

  // 1. Find the corresponding product in the child store
  const childProduct = await shopifyService.getChildProductByHandle(handle);

  if (!childProduct) {
    console.log(`⚠️ Product with handle '${handle}' not found in Child Store. Skipping...`);
    // IMPORTANT: Even if skipped, we MUST respond to Shopify to prevent them from retrying and queuing webhooks!
    return res.status(200).send('Webhook Processed (Product Not Found)');
  }

  // 2. Loop through Master variants and find matching Child variants (matching by SKU)
  // Instead of updating one by one, we will collect all Promises and run them concurrently for maximum speed!
  const updatePromises = [];

  for (const masterVariant of masterProduct.variants) {
    const masterSku = masterVariant.sku;
    const masterPrice = parseFloat(masterVariant.price);
    const newChildPrice = masterPrice * config.priceMultiplier;

    if (!masterSku) {
      console.log(`⚠️ Master variant ${masterVariant.id} has no SKU. Cannot match. Skipping...`);
      continue;
    }

    // Find the matching variant in child product
    const childVariant = childProduct.variants.find(v => v.sku === masterSku);

    if (childVariant) {
      console.log(`🔄 Queuing Price Update for SKU [${masterSku}] from ${childVariant.price} to ${newChildPrice}`);
      // Push the promise into our array (do not await here!)
      updatePromises.push(shopifyService.updateChildVariantPrice(childVariant.id, newChildPrice));
    } else {
      console.log(`⚠️ Variant with SKU [${masterSku}] not found in Child Product. Skipping...`);
    }
  }

  // Execute all updates concurrently in parallel
  if (updatePromises.length > 0) {
    await Promise.all(updatePromises);
    console.log(`⚡ All ${updatePromises.length} variants updated concurrently!`);
  }

  // Send response AFTER all work is done. 
  // In Vercel, if you send this before the work is done, the function freezes and API calls timeout!
  res.status(200).send('Webhook Processed Successfully');
}

module.exports = {
  handleProductUpdate
};
