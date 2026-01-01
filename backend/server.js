const express = require('express');
const cors = require('cors');
const NodeCache = require('node-cache');
const { scrapeAllPlatforms } = require('./scrapers');

const app = express();
const cache = new NodeCache({ stdTTL: 600 }); // Cache for 10 minutes

app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'SastaEkCart API is running' });
});

// Main search endpoint
app.get('/api/search', async (req, res) => {
    try {
        const { query, pincode = '400001' } = req.query;

        if (!query) {
            return res.status(400).json({ error: 'Query parameter is required' });
        }

        // Check cache first
        const cacheKey = `${query}_${pincode}`;
        const cached = cache.get(cacheKey);

        if (cached) {
            console.log(`Cache hit for: ${cacheKey}`);
            return res.json({ products: cached, source: 'cache' });
        }

        console.log(`Scraping for: ${query} (${pincode})`);

        // Scrape all platforms
        const products = await scrapeAllPlatforms(query, pincode);

        // Cache results
        cache.set(cacheKey, products);

        res.json({ products, source: 'live' });

    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({
            error: 'Failed to fetch products',
            message: error.message
        });
    }
});

// Platform-specific endpoints
app.get('/api/blinkit', async (req, res) => {
    try {
        const { query } = req.query;
        const { scrapeBlinkit } = require('./scrapers/blinkit');
        const products = await scrapeBlinkit(query);
        res.json({ products });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/zepto', async (req, res) => {
    try {
        const { query } = req.query;
        const { scrapeZepto } = require('./scrapers/zepto');
        const products = await scrapeZepto(query);
        res.json({ products });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`🚀 SastaEkCart API running on http://localhost:${PORT}`);
    console.log(`📊 Cache TTL: 10 minutes`);
});
