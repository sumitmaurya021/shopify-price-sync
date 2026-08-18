const config = require('../src/config');
const { getChildVariantBySku, updateChildVariantPrice } = require('../src/services/shopifyService');
const { calculateSwedishPrice } = require('../src/utils/priceCalculator');

// Sleep helper for Shopify API rate limit handling
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchMasterProducts(cursor = null) {
  const url = `https://${config.masterStoreUrl}/admin/api/2024-01/graphql.json`;
  const query = `
    query getProducts($cursor: String) {
      products(first: 50, after: $cursor) {
        pageInfo {
          hasNextPage
          endCursor
        }
        edges {
          node {
            id
            title
            variants(first: 100) {
              edges {
                node {
                  id
                  sku
                  price
                  compareAtPrice
                }
              }
            }
          }
        }
      }
    }
  `;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'X-Shopify-Access-Token': config.masterStoreAccessToken,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      query,
      variables: { cursor }
    })
  });

  if (!response.ok) {
    throw new Error(`Master Store GraphQL API error (${response.status}): ${await response.text()}`);
  }

  const data = await response.json();
  if (data.errors) {
    throw new Error(`Master Store GraphQL Errors: ${JSON.stringify(data.errors)}`);
  }

  return data.data?.products;
}

async function syncAllPrices() {
  console.log('=====================================================');
  console.log('🚀 Starting Full Store Price Synchronization');
  console.log(`📦 Master Store: ${config.masterStoreUrl}`);
  console.log(`🇸🇪 Child Store:  ${config.childStoreUrl}`);
  console.log(`✖️ Multiplier:   ${config.priceMultiplier}`);
  console.log('=====================================================\n');

  if (!config.masterStoreAccessToken || config.masterStoreAccessToken.includes('xxxx')) {
    console.error('❌ Error: MASTER_STORE_ACCESS_TOKEN is missing or invalid in .env file.');
    console.error('Please configure a valid Admin API token for Master Store in .env to run full sync.');
    process.exit(1);
  }

  let hasNextPage = true;
  let cursor = null;
  let totalMasterVariants = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  let notFoundCount = 0;
  let noSkuCount = 0;

  try {
    while (hasNextPage) {
      const productsData = await fetchMasterProducts(cursor);
      const productEdges = productsData?.edges || [];

      for (const productEdge of productEdges) {
        const product = productEdge.node;
        const variantEdges = product.variants?.edges || [];

        console.log(`\n📂 Processing Master Product: "${product.title}" (${variantEdges.length} variants)`);

        for (const variantEdge of variantEdges) {
          totalMasterVariants++;
          const masterVariant = variantEdge.node;
          const sku = masterVariant.sku ? masterVariant.sku.trim() : null;

          if (!sku) {
            console.log(`  ⚠️ Variant ID ${masterVariant.id} has no SKU. Skipping.`);
            noSkuCount++;
            continue;
          }

          const masterPrice = parseFloat(masterVariant.price);
          const masterCompareAt = masterVariant.compareAtPrice ? parseFloat(masterVariant.compareAtPrice) : null;

          if (isNaN(masterPrice)) {
            console.log(`  ⚠️ [SKU: ${sku}] Invalid master price: ${masterVariant.price}. Skipping.`);
            skippedCount++;
            continue;
          }

          // Fetch child variant
          const childVariant = await getChildVariantBySku(sku);
          if (!childVariant) {
            console.log(`  ❌ [SKU: ${sku}] Not found in Child Store.`);
            notFoundCount++;
            continue;
          }

          // Expected values
          const expectedPrice = calculateSwedishPrice(masterPrice, config.priceMultiplier);
          const expectedCompareAt = (masterCompareAt !== null && !isNaN(masterCompareAt))
            ? calculateSwedishPrice(masterCompareAt, config.priceMultiplier)
            : null;

          const currentPrice = childVariant.price ? parseFloat(childVariant.price) : null;
          const currentCompareAt = childVariant.compareAtPrice ? parseFloat(childVariant.compareAtPrice) : null;

          // Check if already up to date
          const isPriceMatch = currentPrice !== null && Math.abs(currentPrice - expectedPrice) < 0.001;
          const isCompareAtMatch = (
            (expectedCompareAt === null && currentCompareAt === null) ||
            (expectedCompareAt !== null && currentCompareAt !== null && Math.abs(currentCompareAt - expectedCompareAt) < 0.001)
          );

          if (isPriceMatch && isCompareAtMatch) {
            console.log(`  ⏩ [SKU: ${sku}] Already in sync (Sale: ${currentPrice} SEK, Regular: ${currentCompareAt || 'None'}).`);
            skippedCount++;
          } else {
            console.log(`  🔄 [SKU: ${sku}] Updating Child:`);
            console.log(`     - Sale Price: ${currentPrice} -> ${expectedPrice} SEK (Master: ${masterPrice} DKK * ${config.priceMultiplier})`);
            console.log(`     - Regular Price: ${currentCompareAt || 'None'} -> ${expectedCompareAt || 'None'} SEK (Master: ${masterCompareAt || 'None'} DKK * ${config.priceMultiplier})`);

            const success = await updateChildVariantPrice(childVariant.id, expectedPrice, expectedCompareAt);
            if (success) {
              updatedCount++;
            }

            // Small delay to respect Shopify API rate limits (2 calls/sec bucket)
            await sleep(250);
          }
        }
      }

      hasNextPage = productsData.pageInfo?.hasNextPage;
      cursor = productsData.pageInfo?.endCursor;
    }

    console.log('\n=====================================================');
    console.log('🎉 Full Store Synchronization Complete!');
    console.log(`📊 Total Master Variants Processed: ${totalMasterVariants}`);
    console.log(`✅ Variants Updated:               ${updatedCount}`);
    console.log(`⏩ Already Up-to-Date:             ${skippedCount}`);
    console.log(`❌ SKU Not Found in Child Store:   ${notFoundCount}`);
    console.log(`⚠️ Variants Without SKU:           ${noSkuCount}`);
    console.log('=====================================================\n');
  } catch (error) {
    console.error('❌ Fatal error during sync:', error.message);
  }
}

// Run script directly
if (require.main === module) {
  syncAllPrices();
}

module.exports = { syncAllPrices };
