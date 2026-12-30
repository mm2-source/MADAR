const path = require('path');
const express = require('express');
const { config, getPayPalMode } = require('./src/config/env');
const apiRouter = require('./src/routes/api');

const app = express();
const PUBLIC_DIR = path.join(__dirname, 'public');

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// API routes
app.use('/api', apiRouter);

// Static assets
app.use(
  express.static(PUBLIC_DIR, {
    maxAge: config.nodeEnv === 'production' ? '7d' : 0,
  })
);

// Favicon fallback (avoid returning HTML for /favicon.ico)
app.get('/favicon.ico', (req, res) => {
  res.status(204).end();
});

// Return 404 JSON for unknown /api paths
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// History API SPA fallback — supports direct visits to /product/:slug, /orders/:num, etc.
app.get('*', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.listen(config.port, () => {
  console.log(`\n  مَدَار (MADAR) Storefront running at http://localhost:${config.port}`);
  console.log(`  PayPal Checkout mode: ${getPayPalMode()}\n`);
});
