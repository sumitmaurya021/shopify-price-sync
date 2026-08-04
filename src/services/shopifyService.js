const axios = require('axios');
const config = require('../config');

/**
 * Fetch a product by its handle from the child store
 * @param {string} handle - The product handle
 * @returns {Promise<Object|null>} The product object or null if not found
 */
async function getChildProductByHandle(handle) {
  try {
    const response = await axios.get(`https://${config.childStoreUrl}/admin/api/2024-01/products.json?handle=${handle}`, {
      headers: {
        'X-Shopify-Access-Token': config.childStoreAccessToken,
        'Content-Type': 'application/json'
      }
    });

    if (response.data.products.length > 0) {
      return response.data.products[0];
    }
    return null;
  } catch (error) {
    console.error("Error fetching child product:", error.response?.data || error.message);
    return null;
  }
}

/**
 * Update the price of a specific variant in the child store
 * @param {number|string} variantId - The variant ID to update
 * @param {number} newPrice - The calculated new price
 * @returns {Promise<void>}
 */
async function updateChildVariantPrice(variantId, newPrice) {
  try {
    const payload = {
      variant: {
        id: variantId,
        price: newPrice.toFixed(2) // Ensure format is correct (e.g. 170.00)
      }
    };

    await axios.put(`https://${config.childStoreUrl}/admin/api/2024-01/variants/${variantId}.json`, payload, {
      headers: {
        'X-Shopify-Access-Token': config.childStoreAccessToken,
        'Content-Type': 'application/json'
      }
    });
    console.log(`✅ Successfully updated Variant ID ${variantId} to price ${newPrice}`);
  } catch (error) {
    console.error(`❌ Error updating variant ${variantId}:`, error.response?.data || error.message);
  }
}

module.exports = {
  getChildProductByHandle,
  updateChildVariantPrice
};
