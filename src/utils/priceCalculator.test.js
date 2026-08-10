const { calculateSwedishPrice, calculateSwedishPriceDetails } = require('./priceCalculator');

function runTests() {
  const testCases = [
    { input: 79, multiplier: 1.7, expectedBase: 134.30, expectedFinal: 139, expectedIncrease: 4.70 },
    { input: 129, multiplier: 1.7, expectedBase: 219.30, expectedFinal: 229, expectedIncrease: 9.70 },
    { input: 149, multiplier: 1.7, expectedBase: 253.30, expectedFinal: 259, expectedIncrease: 5.70 },
    { input: 249, multiplier: 1.7, expectedBase: 423.30, expectedFinal: 429, expectedIncrease: 5.70 },
    { input: 100, multiplier: 1.7, expectedBase: 170.00, expectedFinal: 179, expectedIncrease: 9.00 },
    { input: 10, multiplier: 1.7, expectedBase: 17.00, expectedFinal: 19, expectedIncrease: 2.00 },
    { input: 5, multiplier: 1.7, expectedBase: 8.50, expectedFinal: 9, expectedIncrease: 0.50 }
  ];

  let passed = 0;
  let failed = 0;

  console.log('🧪 Running Price Calculator Tests:\n');

  testCases.forEach(({ input, multiplier, expectedBase, expectedFinal, expectedIncrease }) => {
    const details = calculateSwedishPriceDetails(input, multiplier);
    const simpleResult = calculateSwedishPrice(input, multiplier);

    const isBaseOk = Math.abs(details.basePrice - expectedBase) < 0.01;
    const isFinalOk = details.finalPrice === expectedFinal && simpleResult === expectedFinal;
    const isIncreaseOk = Math.abs(details.roundingDifference - expectedIncrease) < 0.01;

    if (isBaseOk && isFinalOk && isIncreaseOk) {
      console.log(`✅ PASS: ${input} DKK × ${multiplier} = ${details.basePrice.toFixed(2)} SEK | Rounding up (+${details.roundingDifference.toFixed(2)} SEK) → ${details.finalPrice} SEK`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${input} DKK × ${multiplier} | Got: base=${details.basePrice}, final=${details.finalPrice}, diff=${details.roundingDifference}`);
      failed++;
    }
  });

  console.log(`\nResults: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
