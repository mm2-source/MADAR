const crypto = require('crypto');
const { readJson, writeJson } = require('../utils/jsonStore');

const PRODUCTS_FILE = 'products.json';

function getAllProducts() {
  return readJson(PRODUCTS_FILE, []);
}

function getProductBySlug(slug) {
  const products = getAllProducts();
  return products.find((p) => p.slug === slug) || null;
}

function getProductById(id) {
  const products = getAllProducts();
  return products.find((p) => p.id === id) || null;
}

function queryProducts({ category, search, sort, featured, inStock, maxPrice } = {}) {
  let list = [...getAllProducts()];

  if (category && category !== 'all') {
    list = list.filter((p) => p.category === category);
  }
  if (featured === true || featured === 'true') {
    list = list.filter((p) => p.featured);
  }
  if (inStock === true || inStock === 'true') {
    list = list.filter((p) => p.stock > 0);
  }
  if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
    const cap = Number(maxPrice);
    list = list.filter((p) => p.price <= cap);
  }
  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
    );
  }

  switch (sort) {
    case 'price_asc':
      list.sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      list.sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      list.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    case 'featured':
    default:
      list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.reviewCount - a.reviewCount);
      break;
  }

  return list;
}

function getCategoriesSummary() {
  const products = getAllProducts();
  const counts = {};
  for (const p of products) {
    if (!counts[p.category]) {
      counts[p.category] = { id: p.category, label: p.categoryLabel, count: 0 };
    }
    counts[p.category].count += 1;
  }
  return Object.values(counts);
}

function addReview(slug, { author, rating, comment }) {
  const products = getAllProducts();
  const idx = products.findIndex((p) => p.slug === slug);
  if (idx === -1) return null;

  const cleanRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
  const newReview = {
    id: `rev-${crypto.randomBytes(4).toString('hex')}`,
    author: String(author).trim(),
    rating: cleanRating,
    date: new Date().toISOString().slice(0, 10),
    comment: String(comment).trim(),
  };

  const product = products[idx];
  product.reviews = [newReview, ...(product.reviews || [])];
  const prevTotal = product.rating * product.reviewCount;
  product.reviewCount += 1;
  product.rating = Number(((prevTotal + cleanRating) / product.reviewCount).toFixed(1));

  writeJson(PRODUCTS_FILE, products);
  return { product, review: newReview };
}

function decrementStock(items) {
  const products = getAllProducts();
  for (const item of items) {
    const product = products.find((p) => p.id === item.productId);
    if (product) {
      product.stock = Math.max(0, product.stock - Number(item.quantity || 0));
    }
  }
  writeJson(PRODUCTS_FILE, products);
}

module.exports = {
  getAllProducts,
  getProductBySlug,
  getProductById,
  queryProducts,
  getCategoriesSummary,
  addReview,
  decrementStock,
};
