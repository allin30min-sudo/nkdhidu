const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');

// Use stealth plugin to avoid detection
puppeteer.use(StealthPlugin());

/**
 * Advanced Blinkit Scraper with Anti-Bot Evasion
 * Uses puppeteer-extra with stealth mode
 */

// Random user agents
const USER_AGENTS = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36'
];

function getRandomUserAgent() {
    return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

async function scrapeBlinkit(query, pincode = '400001') {
    console.log(`\n🛒 [BLINKIT] Starting advanced scrape for "${query}"`);
    console.log(`📍 Pincode: ${pincode}`);

    let browser = null;

    try {
        // Launch browser with stealth mode
        browser = await puppeteer.launch({
            headless: false, // Set to true for production, false for debugging
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--no-first-run',
                '--no-zygote',
                '--disable-gpu',
                '--window-size=1920,1080'
            ]
        });

        const page = await browser.newPage();
        console.log(`  ✓ Browser launched in stealth mode`);

        // Set viewport
        await page.setViewport({ width: 1920, height: 1080 });

        // Set random user agent
        const userAgent = getRandomUserAgent();
        await page.setUserAgent(userAgent);
        console.log(`  ✓ User Agent set`);

        // Set extra headers
        await page.setExtraHTTPHeaders({
            'Accept-Language': 'en-US,en;q=0.9',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Encoding': 'gzip, deflate, br'
        });

        // Navigate to Blinkit search page directly
        const searchUrl = `https://blinkit.com/s/?q=${encodeURIComponent(query)}`;
        console.log(`  🔎 Navigating to: ${searchUrl}`);

        await page.goto(searchUrl, {
            waitUntil: 'networkidle0',
            timeout: 60000
        });

        console.log(`  ✓ Page loaded`);

        // Wait for products to load - try multiple selectors
        console.log(`  ⏳ Waiting for products...`);

        await Promise.race([
            page.waitForSelector('div[id^="product"]', { timeout: 15000 }),
            page.waitForSelector('[class*="Product"]', { timeout: 15000 }),
            page.waitForSelector('img[alt*="product"]', { timeout: 15000 }),
            new Promise(resolve => setTimeout(resolve, 10000))
        ]).catch(() => console.log('  ⚠️  Selector timeout, proceeding anyway'));

        // Additional wait for dynamic content
        await new Promise(resolve => setTimeout(resolve, 5000));

        console.log(`  📦 Extracting products...`);

        // Extract products using multiple strategies
        const products = await page.evaluate(() => {
            const results = [];

            // Strategy 1: Look for product containers with IDs
            const productDivs = document.querySelectorAll('div[id^="product"]');
            console.log(`Strategy 1: Found ${productDivs.length} product divs`);

            productDivs.forEach((div, idx) => {
                try {
                    const id = div.id || `blinkit_${idx}`;

                    // Try to find product name
                    const nameEl = div.querySelector('[class*="name"]') ||
                        div.querySelector('div[class*="Product__UpdatedTitle"]') ||
                        div.querySelector('div[style*="word-break"]');
                    const name = nameEl ? nameEl.textContent.trim() : null;

                    // Try to find price
                    const priceEl = div.querySelector('[class*="price"]') ||
                        div.querySelector('div[class*="Product__UpdatedPriceAndAtcContainer"]');
                    let price = 0;
                    if (priceEl) {
                        const priceText = priceEl.textContent;
                        const priceMatch = priceText.match(/₹\s*(\d+)/);
                        if (priceMatch) {
                            price = parseInt(priceMatch[1]);
                        }
                    }

                    // Try to find image
                    const imgEl = div.querySelector('img');
                    const image = imgEl ? (imgEl.src || imgEl.getAttribute('src')) : '';

                    if (name && price > 0) {
                        results.push({
                            id,
                            name,
                            price,
                            image,
                            delivery: '10 min',
                            available: true
                        });
                    }
                } catch (e) {
                    console.error(`Error extracting product ${idx}:`, e.message);
                }
            });

            // Strategy 2: Look for any elements with product-like content
            if (results.length === 0) {
                console.log('Strategy 2: Trying alternative extraction');

                const allDivs = document.querySelectorAll('div');
                allDivs.forEach((div, idx) => {
                    try {
                        const text = div.textContent;

                        // Check if div contains price pattern
                        if (text.includes('₹') && text.length < 200) {
                            const priceMatch = text.match(/₹\s*(\d+)/);
                            if (priceMatch) {
                                const price = parseInt(priceMatch[1]);

                                // Try to find image nearby
                                const img = div.querySelector('img') || div.parentElement?.querySelector('img');

                                // Try to find name
                                const textNodes = Array.from(div.childNodes).filter(node =>
                                    node.nodeType === 3 && node.textContent.trim().length > 3
                                );
                                const name = textNodes.length > 0 ? textNodes[0].textContent.trim() : `Product ${idx}`;

                                if (price > 0 && price < 10000 && name.length > 3) {
                                    results.push({
                                        id: `blinkit_alt_${idx}`,
                                        name,
                                        price,
                                        image: img ? img.src : '',
                                        delivery: '10 min',
                                        available: true
                                    });
                                }
                            }
                        }
                    } catch (e) { }
                });
            }

            return results.slice(0, 15); // Limit to 15 products
        });

        console.log(`  ✅ Extracted ${products.length} products`);

        // Take screenshot for debugging
        await page.screenshot({ path: `./debug_blinkit_${Date.now()}.png` }).catch(() => { });

        if (products.length > 0) {
            const formattedProducts = products.map((p, idx) => ({
                name: p.name,
                price: p.price,
                image: p.image,
                delivery: p.delivery,
                available: p.available,
                id: p.id || `blinkit_${Date.now()}_${idx}`,
                link: `https://blinkit.com/s/?q=${encodeURIComponent(query)}`
            }));

            console.log(`✅ [BLINKIT] Successfully scraped ${formattedProducts.length} products\n`);
            return formattedProducts;
        }

        console.log(`⚠️  [BLINKIT] No products found\n`);
        return [];

    } catch (error) {
        console.error(`❌ [BLINKIT] Scraping failed:`, error.message);
        return [];

    } finally {
        if (browser) {
            await browser.close();
        }
    }
}

module.exports = { scrapeBlinkit };
