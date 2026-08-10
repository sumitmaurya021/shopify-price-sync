const c = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  
  // Colors
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",
  gray: "\x1b[90m",
  
  // Bright Colors
  brightGreen: "\x1b[92m",
  brightYellow: "\x1b[93m",
  brightCyan: "\x1b[96m",
  brightMagenta: "\x1b[95m",
  
  // Backgrounds
  bgCyan: "\x1b[46m",
  bgBlue: "\x1b[44m",
  bgGreen: "\x1b[42m",
  bgYellow: "\x1b[43m",
  bgRed: "\x1b[41m",
  black: "\x1b[30m"
};

/**
 * Log Webhook Received Header
 */
function logWebhookHeader(productTitle, productId) {
  console.log(`\n${c.bgCyan}${c.black}${c.bold} 📦 WEBHOOK RECEIVED ${c.reset} ${c.brightCyan}${c.bold}"${productTitle}"${c.reset} ${c.gray}(ID: ${productId})${c.reset}`);
}

/**
 * Log Variant Search
 */
function logSearchingSku(sku) {
  console.log(`${c.cyan}🔍 Searching Child Store for SKU:${c.reset} ${c.bold}[${sku}]${c.reset}`);
}

/**
 * Log Price Calculation and Update Action Card
 */
function logVariantCalculation({
  sku,
  masterPrice,
  multiplier,
  basePrice,
  roundingDifference,
  expectedChildPrice,
  currentChildPrice,
  isAlreadyUpdated
}) {
  const line = `${c.gray}─`.repeat(65) + c.reset;
  const boxTop = `${c.cyan}┌${'─'.repeat(65)}┐${c.reset}`;
  const boxBottom = `${c.cyan}└${'─'.repeat(65)}┘${c.reset}`;

  console.log(`\n${boxTop}`);
  console.log(`${c.cyan}│${c.reset} ${c.bold}${c.yellow}🏷️  SKU:${c.reset} ${c.bold}${c.brightCyan}${sku}${c.reset}`);
  console.log(`${c.cyan}├${'─'.repeat(65)}┤${c.reset}`);
  console.log(`${c.cyan}│${c.reset}  ${c.dim}🇩🇰 Master Price (DKK):${c.reset}   ${c.bold}${c.yellow}${masterPrice.toFixed(2)} DKK${c.reset}`);
  console.log(`${c.cyan}│${c.reset}  ${c.dim}✖️  Multiplier:${c.reset}           ${c.gray}× ${multiplier.toFixed(2)}${c.reset}`);
  console.log(`${c.cyan}│${c.reset}  ${c.dim}🇸🇪 Base Swedish Price:${c.reset}   ${c.cyan}${basePrice.toFixed(2)} SEK${c.reset}`);
  console.log(`${c.cyan}│${c.reset}  ${c.dim}⬆️  Round-up to '.9':${c.reset}     ${c.bold}${c.brightGreen}+${roundingDifference.toFixed(2)} SEK${c.reset}  ${c.gray}(Nearest ending in 9)${c.reset}`);
  console.log(`${c.cyan}│${c.reset}  ${c.bold}🎯 Final Target Price:${c.reset}    ${c.bold}${c.brightGreen}${expectedChildPrice.toFixed(2)} SEK${c.reset}`);
  console.log(`${c.cyan}├${'─'.repeat(65)}┤${c.reset}`);
  console.log(`${c.cyan}│${c.reset}  ${c.dim}💰 Current Child Price:${c.reset}   ${c.bold}${c.white}${currentChildPrice.toFixed(2)} SEK${c.reset}`);

  if (isAlreadyUpdated) {
    console.log(`${c.cyan}│${c.reset}  ${c.bold}⚡ Action:${c.reset}               ${c.bgGreen}${c.black}${c.bold} ⏩ ALREADY UP TO DATE ${c.reset} ${c.gray}(Skipping API update)${c.reset}`);
  } else {
    console.log(`${c.cyan}│${c.reset}  ${c.bold}⚡ Action:${c.reset}               ${c.bgYellow}${c.black}${c.bold} 🔄 UPDATING PRICE ${c.reset} ${c.bold}${c.red}${currentChildPrice.toFixed(2)} SEK${c.reset} ➔ ${c.bold}${c.brightGreen}${expectedChildPrice.toFixed(2)} SEK${c.reset}`);
  }
  console.log(`${boxBottom}\n`);
}

/**
 * Log Individual Variant Update Success
 */
function logVariantUpdateSuccess(variantId, formattedPrice) {
  console.log(`  ${c.green}✔${c.reset} ${c.dim}Variant ID ${variantId}:${c.reset} ${c.bold}${c.brightGreen}Price updated to ${formattedPrice} SEK${c.reset}`);
}

/**
 * Log Summary Batch Result
 */
function logBatchSummary(updatedCount) {
  if (updatedCount > 0) {
    console.log(`${c.bgGreen}${c.black}${c.bold} ⚡ SUCCESS ${c.reset} ${c.bold}${c.green}Updated ${updatedCount} variant price(s) in Child Store!${c.reset}\n`);
  } else {
    console.log(`${c.bgBlue}${c.white}${c.bold} ℹ️ INFO ${c.reset} ${c.dim}No variant price updates were necessary.${c.reset}\n`);
  }
}

/**
 * Log Warning/Errors
 */
function logWarning(msg) {
  console.log(`${c.yellow}⚠️  ${msg}${c.reset}`);
}

function logError(msg) {
  console.log(`${c.red}❌ ${msg}${c.reset}`);
}

module.exports = {
  c,
  logWebhookHeader,
  logSearchingSku,
  logVariantCalculation,
  logVariantUpdateSuccess,
  logBatchSummary,
  logWarning,
  logError
};
