const config = require('../config');

/**
 * Fetch a product by its handle from the child store
 * @param {string} handle - The product handle
 * @returns {Promise<Object|null>} The product object or null if not found
 */
async function getChildProductByHandle(handle) {
  try {
    const url = `https://${config.childStoreUrl}/admin/api/2024-01/products.json?handle=${handle}`;
    console.log(`🔍 Fetching child product from: ${url}`);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-Shopify-Access-Token': config.childStoreAccessToken,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`Shopify API responded with status ${response.status}`);
    }

    const data = await response.json();

    if (data.products && data.products.length > 0) {
      return data.products[0];
    }
    return null;
  } catch (error) {
    console.error("❌ Error fetching child product:", error.message);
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
    const url = `https://${config.childStoreUrl}/admin/api/2024-01/variants/${variantId}.json`;
    const payload = {
      variant: {
        id: variantId,
        price: newPrice.toFixed(2) // Ensure format is correct (e.g. 170.00)
      }
    };

    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        'X-Shopify-Access-Token': config.childStoreAccessToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Shopify API responded with status ${response.status}`);
    }

    console.log(`✅ Successfully updated Variant ID ${variantId} to price ${newPrice}`);
  } catch (error) {
    console.error(`❌ Error updating variant ${variantId}:`, error.message);
  }
}

module.exports = {
  getChildProductByHandle,
  updateChildVariantPrice
};
