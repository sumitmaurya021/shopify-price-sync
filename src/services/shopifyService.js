const config = require('../config');
const logger = require('../utils/logger');

/**
 * Fetch a variant by its SKU from the child store using Shopify GraphQL API
 * @param {string} sku - The variant SKU
 * @returns {Promise<Object|null>} The variant object { id, sku, price, compareAtPrice } or null if not found
 */
async function getChildVariantBySku(sku) {
  try {
    const url = `https://${config.childStoreUrl}/admin/api/2024-01/graphql.json`;
    const query = `
      query getVariantBySku($queryStr: String!) {
        productVariants(first: 10, query: $queryStr) {
          edges {
            node {
              id
              legacyResourceId
              sku
              price
              compareAtPrice
            }
          }
        }
      }
    `;

    logger.logSearchingSku(sku);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'X-Shopify-Access-Token': config.childStoreAccessToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        query,
        variables: { queryStr: `sku:${sku}` }
      })
    });

    if (!response.ok) {
      throw new Error(`Shopify GraphQL API responded with status ${response.status}`);
    }

    const data = await response.json();
    if (data.errors) {
      logger.logError(`GraphQL Errors for SKU [${sku}]: ${JSON.stringify(data.errors)}`);
      return null;
    }

    const edges = data.data?.productVariants?.edges || [];
    // Exact match on SKU
    const match = edges.find(edge => edge.node && edge.node.sku === sku);

    if (match) {
      const variantNode = match.node;
      const numericId = variantNode.legacyResourceId || variantNode.id.split('/').pop();
      return {
        id: numericId,
        sku: variantNode.sku,
        price: variantNode.price,
        compareAtPrice: variantNode.compareAtPrice || null
      };
    }

    return null;
  } catch (error) {
    logger.logError(`Error fetching child variant by SKU [${sku}]: ${error.message}`);
    return null;
  }
}

/**
 * Update the price and regular (compare_at_price) of a specific variant in the child store
 * @param {number|string} variantId - The variant ID to update
 * @param {number} newPrice - The calculated new sale/selling price
 * @param {number|null} newCompareAtPrice - The calculated new regular/compare_at_price
 * @returns {Promise<void>}
 */
async function updateChildVariantPrice(variantId, newPrice, newCompareAtPrice = null) {
  try {
    const url = `https://${config.childStoreUrl}/admin/api/2024-01/variants/${variantId}.json`;
    const formattedPrice = newPrice.toFixed(2);
    const formattedCompareAtPrice = (newCompareAtPrice !== null && newCompareAtPrice !== undefined && !isNaN(newCompareAtPrice))
      ? newCompareAtPrice.toFixed(2)
      : null;

    const payload = {
      variant: {
        id: variantId,
        price: formattedPrice,
        compare_at_price: formattedCompareAtPrice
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
      const errorText = await response.text();
      throw new Error(`Shopify API responded with status ${response.status}: ${errorText}`);
    }

    logger.logVariantUpdateSuccess(variantId, formattedPrice);
    return true;
  } catch (error) {
    logger.logError(`Error updating variant ${variantId}: ${error.message}`);
    return false;
  }
}

module.exports = {
  getChildVariantBySku,
  updateChildVariantPrice
};
