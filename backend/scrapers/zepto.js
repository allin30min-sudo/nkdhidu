const puppeteer = require('puppeteer');

async function launchBrowser() {
    return await puppeteer.launch({
        headless: 'new',
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu'
        ]
    });
}

/**
 * Scrape Zepto for products
 */
async function scrapeZepto(query, pincode = '400001') {
    const browser = await launchBrowser();
    const products = [];

    try {
        const page = await browser.newPage();
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');

        const searchUrl = `https://www.zepto.com/search?query=${encodeURIComponent(query)}`;
        console.log(`Scraping Zepto: ${searchUrl}`);

        await page.goto(searchUrl, {
            waitUntil: 'networkidle2',
            timeout: 30000
        });

        await page.waitForSelector('[class*="product"], [data-testid*="product"]', { timeout: 10000 }).catch(() => { });

        const scrapedProducts = await page.evaluate(() => {
            const items = [];
            const productCards = document.querySelectorAll('[class*="product"], [data-testid*="product"], [class*="Product"]');

            productCards.forEach((card, index) => {
                if (index >= 15) return;

                try {
                    const nameEl = card.querySelector('[class*="name"], [class*="title"], h3, h4, p');
                    const name = nameEl ? nameEl.textContent.trim() : '';

                    const priceEl = card.querySelector('[class*="price"], [class*="Price"], span');
                    const priceText = priceEl ? priceEl.textContent.trim() : '';
                    const price = parseInt(priceText.replace(/[^0-9]/g, '')) || 0;

                    const imgEl = card.querySelector('img');
                    const image = imgEl ? (imgEl.src || imgEl.getAttribute('data-src')) : '';

                    const linkEl = card.querySelector('a');
                    const link = linkEl ? linkEl.href : '';
                    const id = link ? link.split('/').pop() || `zepto_${index}` : `zepto_${index}`;

                    if (name && price > 0) {
                        items.push({ name, price, image, link, id });
                    }
                } catch (err) { }
            });

            return items;
        });

        products.push(...scrapedProducts);
        console.log(`Zepto found: ${products.length} products`);

    } catch (error) {
        console.error('Zepto scraping error:', error.message);
    } finally {
        await browser.close();
    }

    return products;
}

module.exports = { scrapeZepto };
