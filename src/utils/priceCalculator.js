const config = require('../config');

/**
 * Calculates the detailed target Swedish (SEK) price from a DKK price.
 * 
 * @param {number} dkkPrice - Price in DKK
 * @param {number} [multiplier] - Multiplier (defaults to config.priceMultiplier or 1.7)
 * @returns {{ basePrice: number, finalPrice: number, roundingDifference: number }}
 */
function calculateSwedishPriceDetails(dkkPrice, multiplier = config.priceMultiplier || 1.7) {
  const numericPrice = parseFloat(dkkPrice);
  if (isNaN(numericPrice)) {
    return { basePrice: 0, finalPrice: 0, roundingDifference: 0 };
  }

  // 1. Base price before rounding
  const basePrice = Math.round(numericPrice * multiplier * 100) / 100;

  // 2. Round UP to the next integer ending in 9
  const finalPrice = Math.ceil((basePrice - 9) / 10) * 10 + 9;

  // 3. Difference added specifically for rounding up to ending in 9
  const roundingDifference = Math.round((finalPrice - basePrice) * 100) / 100;

  return {
    basePrice,
    finalPrice,
    roundingDifference
  };
}

/**
 * Calculates the target Swedish (SEK) price from a DKK price.
 * 
 * @param {number} dkkPrice - Price in DKK
 * @param {number} [multiplier] - Multiplier (defaults to config.priceMultiplier or 1.7)
 * @returns {number} Calculated price ending in 9
 */
function calculateSwedishPrice(dkkPrice, multiplier) {
  return calculateSwedishPriceDetails(dkkPrice, multiplier).finalPrice;
}

module.exports = {
  calculateSwedishPrice,
  calculateSwedishPriceDetails
};
