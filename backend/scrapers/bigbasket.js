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
 * Scrape BigBasket for products
 */
async function scrapeBigBasket(query, pincode = '400001') {
    const browser = await launchBrowser();
    const products = [];

    try {
        const page = await browser.newPage();
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');

        const searchUrl = `https://www.bigbasket.com/ps/?q=${encodeURIComponent(query)}`;
        console.log(`Scraping BigBasket: ${searchUrl}`);

        await page.goto(searchUrl, {
            waitUntil: 'networkidle2',
            timeout: 30000
        });

        await page.waitForSelector('[class*="product"], [qa*="product"]', { timeout: 10000 }).catch(() => { });

        const scrapedProducts = await page.evaluate(() => {
            const items = [];
            const productCards = document.querySelectorAll('[class*="product"], [qa*="product"], [data-qa*="product"]');

            productCards.forEach((card, index) => {
                if (index >= 15) return;

                try {
                    const nameEl = card.querySelector('h3, [class*="name"], [class*="title"], a');
                    const name = nameEl ? nameEl.textContent.trim() : '';

                    const priceEl = card.querySelector('[class*="price"], [class*="Price"], span');
                    const priceText = priceEl ? priceEl.textContent.trim() : '';
                    const price = parseInt(priceText.replace(/[^0-9]/g, '')) || 0;

                    const imgEl = card.querySelector('img');
                    const image = imgEl ? (imgEl.src || imgEl.getAttribute('data-src')) : '';

                    const linkEl = card.querySelector('a');
                    const link = linkEl ? linkEl.href : '';
                    const id = link ? link.split('/').pop() || `bigbasket_${index}` : `bigbasket_${index}`;

                    if (name && price > 0) {
                        items.push({ name, price, image, link, id });
                    }
                } catch (err) { }
            });

            return items;
        });

        products.push(...scrapedProducts);
        console.log(`BigBasket found: ${products.length} products`);

    } catch (error) {
        console.error('BigBasket scraping error:', error.message);
    } finally {
        await browser.close();
    }

    return products;
}

module.exports = { scrapeBigBasket };
