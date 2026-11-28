import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import dns from 'dns/promises';
import net from 'net';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db, hashPassword, initDatabase, mapProductRow, verifyPassword } from './src/db/database.js';

dotenv.config();
initDatabase();

const app = express();
const PORT = 3000;

// Ephemeral 256-bit fallback key in memory if SESSION_SECRET is not provided in env
const SIGNING_KEY = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

app.use(express.json({ limit: '2mb' }));

// Security headers (no X-Frame-Options to preserve AI Studio iframe embedding)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

interface TokenPayload {
  sub: number;
  email: string;
  role: 'customer' | 'admin';
  name: string;
  exp: number;
}

function signToken(payload: Omit<TokenPayload, 'exp'>, ttlSeconds = 60 * 60 * 24 * 7): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SIGNING_KEY).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  try {
    const [encoded, sig] = token.split('.');
    if (!encoded || !sig) return null;
    const expectedSig = crypto.createHmac('sha256', SIGNING_KEY).update(encoded).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function parseBearer(req: Request): TokenPayload | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return verifyToken(header.slice(7).trim());
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const payload = parseBearer(req);
  if (!payload) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const payload = parseBearer(req);
  if (!payload || payload.role !== 'admin') {
    res.status(403).json({ error: 'Admin authorization required.' });
    return;
  }
  req.auth = payload;
  next();
}

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
  } else if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (normalized === '::1' || normalized.startsWith('fe80:') || normalized.startsWith('fc') || normalized.startsWith('fd')) {
      return true;
    }
  }
  return false;
}

async function assertSafePublicHttpsUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS URLs are allowed.');
  }
  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Private or local hostnames are blocked.');
  }
  if (net.isIP(host) && isPrivateIp(host)) {
    throw new Error('Private IP addresses are blocked.');
  }
  const resolved = await dns.lookup(host, { all: true });
  if (!resolved.length || resolved.some((entry) => isPrivateIp(entry.address))) {
    throw new Error('Target hostname resolves to a restricted network range.');
  }
  return parsed;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

// ---------- PUBLIC STOREFRONT ROUTES ----------

app.get('/api/categories', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*, COUNT(p.id) as product_count
       FROM categories c
       LEFT JOIN products p ON p.category_slug = c.slug
       GROUP BY c.id
       ORDER BY c.id ASC`
    )
    .all() as Record<string, unknown>[];

  res.json(
    rows.map((r) => ({
      id: Number(r.id),
      slug: String(r.slug),
      name: String(r.name),
      tagline: String(r.tagline),
      description: String(r.description),
      accentHex: String(r.accent_hex),
      modelType: String(r.model_type),
      heroImage: String(r.hero_image),
      productCount: Number(r.product_count || 0),
    }))
  );
});

app.get('/api/products', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'featured';
  const minRating = Number(req.query.minRating || 0);
  const featured = req.query.featured === 'true';
  const trending = req.query.trending === 'true';
  const bestSeller = req.query.bestSeller === 'true';

  const whereClauses: string[] = [];
  const params: unknown[] = [];

  if (category && category !== 'all') {
    whereClauses.push('p.category_slug = ?');
    params.push(category);
  }
  if (search) {
    whereClauses.push('(p.name LIKE ? OR p.brand LIKE ? OR p.short_description LIKE ? OR p.sku LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }
  if (minRating > 0 && Number.isFinite(minRating)) {
    whereClauses.push('p.rating >= ?');
    params.push(minRating);
  }
  if (featured) whereClauses.push('p.featured = 1');
  if (trending) whereClauses.push('p.trending = 1');
  if (bestSeller) whereClauses.push('p.best_seller = 1');

  const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';
  let orderSql = 'ORDER BY p.featured DESC, p.id ASC';
  if (sort === 'price_asc') orderSql = 'ORDER BY p.price ASC';
  else if (sort === 'price_desc') orderSql = 'ORDER BY p.price DESC';
  else if (sort === 'rating') orderSql = 'ORDER BY p.rating DESC, p.review_count DESC';
  else if (sort === 'newest') orderSql = 'ORDER BY p.created_at DESC, p.id DESC';

  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON c.slug = p.category_slug
       ${whereSql}
       ${orderSql}`
    )
    .all(...params) as Record<string, unknown>[];

  res.json(rows.map(mapProductRow));
});

app.get('/api/products/:slug', (req, res) => {
  const slug = String(req.params.slug || '').trim();
  const row = db
    .prepare(
      `SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON c.slug = p.category_slug
       WHERE p.slug = ?`
    )
    .get(slug) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const product = mapProductRow(row);
  const reviews = db
    .prepare('SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC, id DESC')
    .all(product.id) as Record<string, unknown>[];

  const relatedRows = db
    .prepare(
      `SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON c.slug = p.category_slug
       WHERE p.category_slug = ? AND p.id != ?
       ORDER BY p.featured DESC
       LIMIT 4`
    )
    .all(product.categorySlug, product.id) as Record<string, unknown>[];

  res.json({
    product,
    reviews: reviews.map((r) => ({
      id: Number(r.id),
      productId: Number(r.product_id),
      authorName: String(r.author_name),
      authorLocation: String(r.author_location),
      rating: Number(r.rating),
      title: String(r.title),
      comment: String(r.comment),
      verifiedPurchase: Boolean(r.verified_purchase),
      createdAt: String(r.created_at),
    })),
    related: relatedRows.map(mapProductRow),
  });
});

app.post('/api/products/:id/reviews', (req, res) => {
  const productId = Number(req.params.id);
  const { authorName, authorLocation, rating, title, comment } = req.body ?? {};
  if (!Number.isInteger(productId) || productId <= 0) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }
  const cleanName = typeof authorName === 'string' ? authorName.trim().slice(0, 80) : '';
  const cleanLocation = typeof authorLocation === 'string' ? authorLocation.trim().slice(0, 80) : 'Global Customer';
  const cleanTitle = typeof title === 'string' ? title.trim().slice(0, 120) : '';
  const cleanComment = typeof comment === 'string' ? comment.trim().slice(0, 1000) : '';
  const numRating = Math.min(5, Math.max(1, Math.round(Number(rating || 5))));

  if (!cleanName || !cleanTitle || !cleanComment) {
    res.status(400).json({ error: 'Name, review title, and comment are required.' });
    return;
  }

  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const insert = db.prepare(`
    INSERT INTO reviews (product_id, author_name, author_location, rating, title, comment, verified_purchase)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `);
  const info = insert.run(productId, cleanName, cleanLocation || 'Global', numRating, cleanTitle, cleanComment);

  const stats = db
    .prepare('SELECT AVG(rating) as avg_rating, COUNT(*) as cnt FROM reviews WHERE product_id = ?')
    .get(productId) as { avg_rating: number; cnt: number };

  db.prepare('UPDATE products SET rating = ?, review_count = ? WHERE id = ?').run(
    Math.round(stats.avg_rating * 10) / 10,
    stats.cnt,
    productId
  );

  res.status(201).json({
    id: Number(info.lastInsertRowid),
    productId,
    authorName: cleanName,
    authorLocation: cleanLocation || 'Global',
    rating: numRating,
    title: cleanTitle,
    comment: cleanComment,
    verifiedPurchase: true,
    createdAt: new Date().toISOString(),
  });
});

app.post('/api/coupons/validate', (req, res) => {
  const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
  const subtotal = Number(req.body?.subtotal || 0);
  if (!code) {
    res.status(400).json({ valid: false, message: 'Enter a discount code.' });
    return;
  }
  const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1').get(code) as
    | { code: string; discount_percent: number; min_subtotal: number }
    | undefined;

  if (!coupon) {
    res.status(404).json({ valid: false, code, discountPercent: 0, discountAmount: 0, message: 'Coupon code not found or expired.' });
    return;
  }
  if (subtotal < coupon.min_subtotal) {
    res.status(400).json({
      valid: false,
      code,
      discountPercent: coupon.discount_percent,
      discountAmount: 0,
      message: `Minimum subtotal of $${coupon.min_subtotal} required for ${coupon.code}.`,
    });
    return;
  }
  const discountAmount = Math.round(subtotal * (coupon.discount_percent / 100) * 100) / 100;
  res.json({
    valid: true,
    code: coupon.code,
    discountPercent: coupon.discount_percent,
    discountAmount,
    message: `${coupon.discount_percent}% discount applied (${coupon.code}).`,
  });
});

app.post('/api/newsletter', (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)').run(email);
  res.status(201).json({ subscribed: true, message: 'Subscribed to NEXORA 3D hardware briefings.' });
});

app.post('/api/contact', (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 100) : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 120) : '';
  const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim().slice(0, 160) : '';
  const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 2000) : '';

  if (!name || !email || !subject || !message) {
    res.status(400).json({ error: 'All contact fields are required.' });
    return;
  }

  db.prepare('INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)').run(
    name,
    email,
    subject,
    message
  );
  res.status(201).json({ received: true, message: 'Support inquiry logged. Average response time is under 4 business hours.' });
});

app.get('/api/orders/track', (req, res) => {
  const orderNumber = typeof req.query.orderNumber === 'string' ? req.query.orderNumber.trim().toUpperCase() : '';
  const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';

  if (!orderNumber) {
    res.status(400).json({ error: 'Order number is required.' });
    return;
  }

  const order = db.prepare('SELECT * FROM orders WHERE UPPER(order_number) = ?').get(orderNumber) as
    | Record<string, unknown>
    | undefined;

  if (!order) {
    res.status(404).json({ error: 'Order number not found.' });
    return;
  }

  if (email && String(order.customer_email).toLowerCase() !== email) {
    res.status(403).json({ error: 'Email address does not match this order record.' });
    return;
  }

  const items = db
    .prepare('SELECT * FROM order_items WHERE order_id = ?')
    .all(Number(order.id)) as Record<string, unknown>[];

  res.json(mapOrderRow(order, items));
});

function mapOrderRow(order: Record<string, unknown>, items: Record<string, unknown>[]) {
  return {
    id: Number(order.id),
    orderNumber: String(order.order_number),
    userId: order.user_id ? Number(order.user_id) : null,
    customerName: String(order.customer_name),
    customerEmail: String(order.customer_email),
    customerPhone: String(order.customer_phone),
    shippingAddress: String(order.shipping_address),
    shippingCity: String(order.shipping_city),
    shippingPostal: String(order.shipping_postal),
    shippingCountry: String(order.shipping_country),
    shippingMethod: String(order.shipping_method),
    subtotal: Number(order.subtotal),
    shippingCost: Number(order.shipping_cost),
    discountAmount: Number(order.discount_amount),
    couponCode: order.coupon_code ? String(order.coupon_code) : null,
    total: Number(order.total),
    currency: String(order.currency),
    paymentStatus: String(order.payment_status),
    paymentGateway: String(order.payment_gateway),
    gatewaySessionId: order.gateway_session_id ? String(order.gateway_session_id) : null,
    fulfillmentStatus: String(order.fulfillment_status),
    trackingNumber: order.tracking_number ? String(order.tracking_number) : null,
    carrier: order.carrier ? String(order.carrier) : null,
    supplierOrderId: order.supplier_order_id ? String(order.supplier_order_id) : null,
    createdAt: String(order.created_at),
    updatedAt: String(order.updated_at),
    items: items.map((it) => ({
      id: Number(it.id),
      productId: Number(it.product_id),
      productName: String(it.product_name),
      sku: String(it.sku),
      colorName: String(it.color_name),
      quantity: Number(it.quantity),
      unitPrice: Number(it.unit_price),
    })),
  };
}

// ---------- AUTH ROUTES ----------

app.post('/api/auth/register', (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 120) : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const country = typeof req.body?.country === 'string' ? req.body.country.trim().slice(0, 80) : 'United States';

  if (!name || !email || password.length < 8) {
    res.status(400).json({ error: 'Name, valid email, and a password of at least 8 characters are required.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const passwordHash = hashPassword(password);
  const info = db
    .prepare('INSERT INTO users (name, email, password_hash, role, country) VALUES (?, ?, ?, ?, ?)')
    .run(name, email, passwordHash, 'customer', country || 'United States');

  const userId = Number(info.lastInsertRowid);
  const token = signToken({ sub: userId, email, role: 'customer', name });
  res.status(201).json({
    token,
    user: { id: userId, name, email, role: 'customer', country: country || 'United States', createdAt: new Date().toISOString() },
  });
});

app.post('/api/auth/login', (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as Record<string, unknown> | undefined;
  if (!user || !verifyPassword(password, String(user.password_hash))) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const role = user.role === 'admin' ? 'admin' : 'customer';
  const token = signToken({
    sub: Number(user.id),
    email: String(user.email),
    role,
    name: String(user.name),
  });

  res.json({
    token,
    user: {
      id: Number(user.id),
      name: String(user.name),
      email: String(user.email),
      role,
      country: String(user.country),
      createdAt: String(user.created_at),
    },
  });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const user = db
    .prepare('SELECT id, name, email, role, country, created_at FROM users WHERE id = ?')
    .get(req.auth!.sub) as Record<string, unknown> | undefined;
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({
    id: Number(user.id),
    name: String(user.name),
    email: String(user.email),
    role: String(user.role),
    country: String(user.country),
    createdAt: String(user.created_at),
  });
});

app.get('/api/account/orders', requireAuth, (req: AuthedRequest, res) => {
  const orders = db
    .prepare('SELECT * FROM orders WHERE user_id = ? OR LOWER(customer_email) = ? ORDER BY created_at DESC')
    .all(req.auth!.sub, req.auth!.email.toLowerCase()) as Record<string, unknown>[];

  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  res.json(orders.map((o) => mapOrderRow(o, getItems.all(Number(o.id)) as Record<string, unknown>[])));
});

// ---------- CHECKOUT & REAL STRIPE GATEWAY ----------

app.get('/api/payments/status', (_req, res) => {
  const configured = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.trim().length > 0);
  res.json({
    stripeConfigured: configured,
    mode: configured ? (process.env.STRIPE_SECRET_KEY!.startsWith('sk_live_') ? 'live' : 'test') : 'unconfigured',
  });
});

app.post('/api/payments/create-checkout-session', async (req: AuthedRequest, res) => {
  const authUser = parseBearer(req);
  const {
    customerName,
    customerEmail,
    customerPhone,
    shippingAddress,
    shippingCity,
    shippingPostal,
    shippingCountry,
    shippingMethod,
    couponCode,
    currency,
    items,
  } = req.body ?? {};

  if (
    !customerName ||
    !customerEmail ||
    !customerPhone ||
    !shippingAddress ||
    !shippingCity ||
    !shippingPostal ||
    !shippingCountry ||
    !Array.isArray(items) ||
    items.length === 0
  ) {
    res.status(400).json({ error: 'Complete shipping details and at least one cart item are required.' });
    return;
  }

  // Recompute prices server-side from authoritative DB catalog
  let subtotal = 0;
  const verifiedItems: { productId: number; name: string; sku: string; colorName: string; quantity: number; unitPrice: number }[] = [];

  for (const item of items) {
    const productId = Number(item?.productId);
    const quantity = Math.max(1, Math.min(20, Math.round(Number(item?.quantity || 1))));
    const row = db.prepare('SELECT * FROM products WHERE id = ?').get(productId) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(400).json({ error: `Product ID ${productId} is no longer available.` });
      return;
    }
    if (Number(row.stock) < quantity) {
      res.status(400).json({ error: `Insufficient stock for ${String(row.name)}.` });
      return;
    }
    const unitPrice = Number(row.price);
    subtotal += unitPrice * quantity;
    verifiedItems.push({
      productId,
      name: String(row.name),
      sku: String(row.sku),
      colorName: typeof item?.colorName === 'string' ? item.colorName.slice(0, 60) : 'Standard',
      quantity,
      unitPrice,
    });
  }

  const method = String(shippingMethod || 'standard');
  const shippingCost = method === 'priority' ? 35 : method === 'express' ? (subtotal >= 300 ? 0 : 18) : subtotal >= 150 ? 0 : 12;

  let discountAmount = 0;
  let appliedCoupon: string | null = null;
  if (typeof couponCode === 'string' && couponCode.trim()) {
    const coupon = db
      .prepare('SELECT * FROM coupons WHERE code = ? AND active = 1')
      .get(couponCode.trim().toUpperCase()) as { code: string; discount_percent: number; min_subtotal: number } | undefined;
    if (coupon && subtotal >= coupon.min_subtotal) {
      discountAmount = Math.round(subtotal * (coupon.discount_percent / 100) * 100) / 100;
      appliedCoupon = coupon.code;
    }
  }

  const total = Math.max(0, Math.round((subtotal + shippingCost - discountAmount) * 100) / 100);
  const orderNumber = `NX-2026-${Math.floor(1000 + Math.random() * 9000)}`;

  // Save draft order awaiting real gateway confirmation
  const insertOrder = db.prepare(`
    INSERT INTO orders (
      order_number, user_id, customer_name, customer_email, customer_phone,
      shipping_address, shipping_city, shipping_postal, shipping_country, shipping_method,
      subtotal, shipping_cost, discount_amount, coupon_code, total, currency,
      payment_status, payment_gateway, fulfillment_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'awaiting_gateway', 'stripe', 'pending')
  `);

  const insertOrderItem = db.prepare(`
    INSERT INTO order_items (order_id, product_id, product_name, sku, color_name, quantity, unit_price)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const orderId = db.transaction(() => {
    const resOrder = insertOrder.run(
      orderNumber,
      authUser ? authUser.sub : null,
      String(customerName).trim().slice(0, 100),
      String(customerEmail).trim().toLowerCase().slice(0, 120),
      String(customerPhone).trim().slice(0, 40),
      String(shippingAddress).trim().slice(0, 200),
      String(shippingCity).trim().slice(0, 80),
      String(shippingPostal).trim().slice(0, 30),
      String(shippingCountry).trim().slice(0, 80),
      method,
      subtotal,
      shippingCost,
      discountAmount,
      appliedCoupon,
      total,
      String(currency || 'USD').slice(0, 8)
    );
    const id = Number(resOrder.lastInsertRowid);
    for (const it of verifiedItems) {
      insertOrderItem.run(id, it.productId, it.name, it.sku, it.colorName, it.quantity, it.unitPrice);
    }
    return id;
  })();

  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeKey) {
    res.status(503).json({
      configured: false,
      orderNumber,
      total,
      error:
        'Live payment gateway is not configured (STRIPE_SECRET_KEY missing). Your draft order was saved awaiting gateway confirmation—no payment was simulated.',
    });
    return;
  }

  // Real Stripe Checkout Sessions API call
  const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  const params = new URLSearchParams();
  params.append('mode', 'payment');
  params.append('customer_email', String(customerEmail).trim().toLowerCase());
  params.append('success_url', `${origin}/checkout?session_id={CHECKOUT_SESSION_ID}&order=${orderNumber}`);
  params.append('cancel_url', `${origin}/checkout?cancelled=true&order=${orderNumber}`);
  params.append('metadata[orderNumber]', orderNumber);
  params.append('metadata[orderId]', String(orderId));
  params.append('line_items[0][price_data][currency]', 'usd');
  params.append('line_items[0][price_data][product_data][name]', `NEXORA 3D Order ${orderNumber}`);
  params.append('line_items[0][price_data][unit_amount]', String(Math.round(total * 100)));
  params.append('line_items[0][quantity]', '1');

  try {
    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    const stripeData = (await stripeRes.json()) as { id?: string; url?: string; error?: { message?: string } };
    if (!stripeRes.ok || !stripeData.id || !stripeData.url) {
      res.status(502).json({ error: stripeData.error?.message || 'Stripe session creation failed.' });
      return;
    }

    db.prepare('UPDATE orders SET gateway_session_id = ? WHERE id = ?').run(stripeData.id, orderId);
    res.json({ configured: true, orderNumber, sessionId: stripeData.id, checkoutUrl: stripeData.url });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'Unable to reach Stripe payment gateway.' });
  }
});

app.get('/api/payments/verify-session', async (req, res) => {
  const sessionId = typeof req.query.session_id === 'string' ? req.query.session_id.trim() : '';
  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!sessionId || !stripeKey) {
    res.status(400).json({ verified: false, error: 'Missing Stripe session ID or gateway configuration.' });
    return;
  }

  try {
    const stripeRes = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
      headers: { Authorization: `Bearer ${stripeKey}` },
    });
    const session = (await stripeRes.json()) as {
      id?: string;
      payment_status?: string;
      metadata?: { orderNumber?: string };
      error?: { message?: string };
    };
    if (!stripeRes.ok || session.payment_status !== 'paid') {
      res.status(402).json({ verified: false, error: session.error?.message || 'Payment not confirmed by Stripe.' });
      return;
    }

    const order = db
      .prepare('SELECT * FROM orders WHERE gateway_session_id = ?')
      .get(sessionId) as Record<string, unknown> | undefined;

    if (!order) {
      res.status(404).json({ verified: false, error: 'Order record not found for verified session.' });
      return;
    }

    if (order.payment_status !== 'paid') {
      const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(Number(order.id)) as Record<string, unknown>[];
      db.transaction(() => {
        db.prepare(
          "UPDATE orders SET payment_status = 'paid', fulfillment_status = 'processing', updated_at = datetime('now') WHERE id = ?"
        ).run(Number(order.id));
        for (const it of items) {
          db.prepare('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?').run(
            Number(it.quantity),
            Number(it.product_id)
          );
        }
      })();
    }

    const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(order.id)) as Record<string, unknown>;
    const updatedItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(Number(order.id)) as Record<string, unknown>[];
    res.json({ verified: true, order: mapOrderRow(updatedOrder, updatedItems) });
  } catch (err) {
    res.status(502).json({ verified: false, error: err instanceof Error ? err.message : 'Stripe verification error.' });
  }
});

// ---------- ADMIN AUTH & CLAIM FLOW ----------

app.get('/api/admin/auth-status', (_req, res) => {
  const envPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  const claimedRow = db.prepare("SELECT value FROM app_settings WHERE key = 'admin_passcode_hash'").get() as
    | { value: string }
    | undefined;
  res.json({
    envConfigured: envPasscode,
    claimed: Boolean(claimedRow),
  });
});

app.post('/api/admin/claim', (req, res) => {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  const existing = db.prepare("SELECT value FROM app_settings WHERE key = 'admin_passcode_hash'").get();
  if (envPasscode || existing) {
    res.status(403).json({ error: 'Admin access has already been claimed or configured via environment secrets.' });
    return;
  }

  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : 'admin@nexora3d.store';
  if (passcode.length < 8) {
    res.status(400).json({ error: 'Choose an admin passcode of at least 8 characters.' });
    return;
  }

  const hash = hashPassword(passcode);
  const inserted = db
    .prepare("INSERT OR IGNORE INTO app_settings (key, value) VALUES ('admin_passcode_hash', ?)")
    .run(hash);
  if (inserted.changes === 0) {
    res.status(403).json({ error: 'Admin access was already claimed.' });
    return;
  }

  const token = signToken({ sub: 0, email, role: 'admin', name: 'NEXORA Administrator' });
  res.status(201).json({ token, role: 'admin', email });
});

app.post('/api/admin/login', (req, res) => {
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();

  if (envPasscode) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPasscode);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }
    const token = signToken({ sub: 0, email: 'admin@nexora3d.store', role: 'admin', name: 'NEXORA Administrator' });
    res.json({ token, role: 'admin' });
    return;
  }

  const claimedRow = db.prepare("SELECT value FROM app_settings WHERE key = 'admin_passcode_hash'").get() as
    | { value: string }
    | undefined;
  if (!claimedRow || !verifyPassword(passcode, claimedRow.value)) {
    res.status(401).json({ error: 'Invalid admin passcode.' });
    return;
  }

  const token = signToken({ sub: 0, email: 'admin@nexora3d.store', role: 'admin', name: 'NEXORA Administrator' });
  res.json({ token, role: 'admin' });
});

// ---------- PROTECTED ADMIN & DROPSHIPPING ROUTES ----------

app.get('/api/admin/analytics', requireAdmin, (_req, res) => {
  const productCount = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
  const lowStockCount = (db.prepare('SELECT COUNT(*) as c FROM products WHERE stock <= 15').get() as { c: number }).c;
  const orderStats = db
    .prepare(
      `SELECT COUNT(*) as total_orders,
              COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total ELSE 0 END), 0) as paid_revenue,
              COALESCE(SUM(total), 0) as gross_pipeline
       FROM orders`
    )
    .get() as { total_orders: number; paid_revenue: number; gross_pipeline: number };
  const customerCount = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  const subscriberCount = (db.prepare('SELECT COUNT(*) as c FROM newsletter_subscribers').get() as { c: number }).c;
  const categoryBreakdown = db
    .prepare(
      `SELECT c.name, COUNT(p.id) as products, COALESCE(SUM(p.stock), 0) as units
       FROM categories c
       LEFT JOIN products p ON p.category_slug = c.slug
       GROUP BY c.id`
    )
    .all();

  res.json({
    productCount,
    lowStockCount,
    totalOrders: Number(orderStats.total_orders),
    paidRevenue: Number(orderStats.paid_revenue),
    grossPipeline: Number(orderStats.gross_pipeline),
    customerCount,
    subscriberCount,
    categoryBreakdown,
  });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const b = req.body ?? {};
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const brand = typeof b.brand === 'string' ? b.brand.trim() : 'NEXORA';
  const categorySlug = typeof b.categorySlug === 'string' ? b.categorySlug.trim() : 'accessories';
  const price = Number(b.price);
  const compareAtPrice = b.compareAtPrice ? Number(b.compareAtPrice) : null;
  const stock = Math.max(0, Math.round(Number(b.stock ?? 25)));
  const sku = typeof b.sku === 'string' && b.sku.trim() ? b.sku.trim().toUpperCase() : `NX-${Date.now().toString().slice(-6)}`;
  const modelType = typeof b.modelType === 'string' ? b.modelType : 'powerbank';
  const shortDescription = typeof b.shortDescription === 'string' ? b.shortDescription.trim() : '';
  const description = typeof b.description === 'string' ? b.description.trim() : shortDescription;
  const images = Array.isArray(b.images) ? b.images : [];
  const colors = Array.isArray(b.colors) && b.colors.length ? b.colors : [{ name: 'Obsidian', hex: '#181B24' }];
  const specs = Array.isArray(b.specs) ? b.specs : [];

  if (!name || !Number.isFinite(price) || price <= 0) {
    res.status(400).json({ error: 'Valid product name and positive price are required.' });
    return;
  }

  const slug = `${slugify(name)}-${Math.floor(100 + Math.random() * 900)}`;
  const info = db
    .prepare(
      `INSERT INTO products (
        slug, name, brand, category_slug, price, compare_at_price, stock, sku, model_type,
        featured, trending, best_seller, short_description, description, images_json, colors_json, specs_json, supplier_source
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      slug,
      name,
      brand,
      categorySlug,
      price,
      compareAtPrice,
      stock,
      sku,
      modelType,
      b.featured ? 1 : 0,
      b.trending ? 1 : 0,
      b.bestSeller ? 1 : 0,
      shortDescription || `${brand} precision hardware`,
      description || `${brand} precision hardware`,
      JSON.stringify(images),
      JSON.stringify(colors),
      JSON.stringify(specs),
      typeof b.supplierSource === 'string' ? b.supplierSource : 'Admin Catalog'
    );

  const created = db
    .prepare('SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON c.slug = p.category_slug WHERE p.id = ?')
    .get(Number(info.lastInsertRowid)) as Record<string, unknown>;
  res.status(201).json(mapProductRow(created));
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const b = req.body ?? {};
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  db.prepare(
    `UPDATE products SET
      name = ?, brand = ?, category_slug = ?, price = ?, compare_at_price = ?,
      stock = ?, model_type = ?, featured = ?, trending = ?, best_seller = ?,
      short_description = ?, description = ?
     WHERE id = ?`
  ).run(
    typeof b.name === 'string' && b.name.trim() ? b.name.trim() : existing.name,
    typeof b.brand === 'string' && b.brand.trim() ? b.brand.trim() : existing.brand,
    typeof b.categorySlug === 'string' && b.categorySlug.trim() ? b.categorySlug.trim() : existing.category_slug,
    b.price !== undefined ? Number(b.price) : Number(existing.price),
    b.compareAtPrice !== undefined ? (b.compareAtPrice ? Number(b.compareAtPrice) : null) : existing.compare_at_price,
    b.stock !== undefined ? Math.max(0, Math.round(Number(b.stock))) : Number(existing.stock),
    typeof b.modelType === 'string' ? b.modelType : existing.model_type,
    b.featured !== undefined ? (b.featured ? 1 : 0) : existing.featured,
    b.trending !== undefined ? (b.trending ? 1 : 0) : existing.trending,
    b.bestSeller !== undefined ? (b.bestSeller ? 1 : 0) : existing.best_seller,
    typeof b.shortDescription === 'string' ? b.shortDescription.trim() : existing.short_description,
    typeof b.description === 'string' ? b.description.trim() : existing.description,
    id
  );

  const updated = db
    .prepare('SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON c.slug = p.category_slug WHERE p.id = ?')
    .get(id) as Record<string, unknown>;
  res.json(mapProductRow(updated));
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ deleted: true });
});

app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const tagline = typeof req.body?.tagline === 'string' ? req.body.tagline.trim() : '';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
  const accentHex = typeof req.body?.accentHex === 'string' ? req.body.accentHex.trim() : '#7C3AED';
  const modelType = typeof req.body?.modelType === 'string' ? req.body.modelType.trim() : 'powerbank';

  if (!name || !tagline) {
    res.status(400).json({ error: 'Category name and tagline are required.' });
    return;
  }

  const slug = slugify(name);
  db.prepare(
    'INSERT INTO categories (slug, name, tagline, description, accent_hex, model_type, hero_image) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(
    slug,
    name,
    tagline,
    description || tagline,
    accentHex,
    modelType,
    '/src/assets/images/product_smarthome_hub_1795876744593.jpg'
  );
  res.status(201).json({ slug, name, tagline, description, accentHex, modelType });
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.json({ deleted: true });
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as Record<string, unknown>[];
  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  res.json(orders.map((o) => mapOrderRow(o, getItems.all(Number(o.id)) as Record<string, unknown>[])));
});

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const { fulfillmentStatus, trackingNumber, carrier } = req.body ?? {};
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  db.prepare(
    `UPDATE orders
     SET fulfillment_status = ?, tracking_number = ?, carrier = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    typeof fulfillmentStatus === 'string' ? fulfillmentStatus : existing.fulfillment_status,
    typeof trackingNumber === 'string' ? trackingNumber.trim() : existing.tracking_number,
    typeof carrier === 'string' ? carrier.trim() : existing.carrier,
    id
  );

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown>;
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(id) as Record<string, unknown>[];
  res.json(mapOrderRow(updated, items));
});

app.get('/api/admin/customers', requireAdmin, (_req, res) => {
  const users = db
    .prepare('SELECT id, name, email, role, country, created_at FROM users ORDER BY created_at DESC')
    .all();
  res.json(users);
});

// ---------- REAL DROPSHIPPING INTEGRATIONS (SHOPIFY / CJ / JSON FEED) ----------

app.get('/api/dropshipping/status', requireAdmin, (_req, res) => {
  const shopifyDomain = process.env.SHOPIFY_STORE_DOMAIN?.trim() || '';
  const shopifyToken = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN?.trim() || '';
  const cjKey = process.env.CJ_API_KEY?.trim() || '';
  const logs = db.prepare('SELECT * FROM supplier_sync_logs ORDER BY created_at DESC LIMIT 15').all();

  res.json({
    shopifyConfigured: Boolean(shopifyDomain && shopifyToken),
    shopifyDomain: shopifyDomain || null,
    cjConfigured: Boolean(cjKey),
    logs,
  });
});

app.post('/api/dropshipping/shopify/sync', requireAdmin, async (_req, res) => {
  const domain = process.env.SHOPIFY_STORE_DOMAIN?.trim();
  const token = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN?.trim();

  if (!domain || !token) {
    db.prepare('INSERT INTO supplier_sync_logs (provider, action, status, details) VALUES (?, ?, ?, ?)').run(
      'Shopify Admin API',
      'Catalog & Inventory Sync',
      'unconfigured',
      'SHOPIFY_STORE_DOMAIN or SHOPIFY_ADMIN_ACCESS_TOKEN not configured in environment.'
    );
    res.status(503).json({
      error: 'Shopify Admin API credentials (SHOPIFY_STORE_DOMAIN & SHOPIFY_ADMIN_ACCESS_TOKEN) are not configured.',
    });
    return;
  }

  try {
    const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    const apiUrl = `https://${cleanDomain}/admin/api/2025-01/products.json?limit=50`;
    await assertSafePublicHttpsUrl(apiUrl);

    const shopifyRes = await fetch(apiUrl, {
      headers: {
        'X-Shopify-Access-Token': token,
        'Content-Type': 'application/json',
      },
    });

    if (!shopifyRes.ok) {
      const text = await shopifyRes.text();
      db.prepare('INSERT INTO supplier_sync_logs (provider, action, status, details) VALUES (?, ?, ?, ?)').run(
        'Shopify Admin API',
        'Catalog & Inventory Sync',
        'error',
        `HTTP ${shopifyRes.status}: ${text.slice(0, 200)}`
      );
      res.status(502).json({ error: `Shopify API returned HTTP ${shopifyRes.status}` });
      return;
    }

    const data = (await shopifyRes.json()) as {
      products?: Array<{
        id: number;
        title: string;
        handle: string;
        vendor: string;
        body_html?: string;
        variants?: Array<{ price?: string; compare_at_price?: string; sku?: string; inventory_quantity?: number }>;
      }>;
    };

    const imported = data.products || [];
    const upsert = db.prepare(`
      INSERT INTO products (
        slug, name, brand, category_slug, price, compare_at_price, stock, sku, model_type,
        short_description, description, images_json, colors_json, specs_json, supplier_source, supplier_product_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(slug) DO UPDATE SET
        price = excluded.price,
        stock = excluded.stock,
        supplier_source = excluded.supplier_source
    `);

    const tx = db.transaction(() => {
      for (const p of imported) {
        const v = p.variants?.[0];
        const price = Number(v?.price || 199);
        const compareAt = v?.compare_at_price ? Number(v.compare_at_price) : null;
        const stock = Number(v?.inventory_quantity ?? 20);
        const sku = v?.sku || `SHP-${p.id}`;
        const plainDesc = String(p.body_html || p.title).replace(/<[^>]+>/g, ' ').trim().slice(0, 400);
        upsert.run(
          `shopify-${p.handle}`,
          p.title,
          p.vendor || 'Shopify Partner',
          'accessories',
          price,
          compareAt,
          Math.max(0, stock),
          sku,
          'powerbank',
          plainDesc.slice(0, 120) || p.title,
          plainDesc || p.title,
          JSON.stringify([]),
          JSON.stringify([{ name: 'Standard Finish', hex: '#374151' }]),
          JSON.stringify([{ label: 'Source', value: 'Shopify Admin API' }]),
          `Shopify (${cleanDomain})`,
          String(p.id)
        );
      }
    });
    tx();

    db.prepare('INSERT INTO supplier_sync_logs (provider, action, status, details) VALUES (?, ?, ?, ?)').run(
      'Shopify Admin API',
      'Catalog & Inventory Sync',
      'success',
      `Synchronized ${imported.length} products from ${cleanDomain}.`
    );

    res.json({ synced: imported.length });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'Shopify sync failed.' });
  }
});

app.post('/api/dropshipping/shopify/forward-order', requireAdmin, async (req, res) => {
  const orderId = Number(req.body?.orderId);
  const domain = process.env.SHOPIFY_STORE_DOMAIN?.trim();
  const token = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN?.trim();

  if (!domain || !token) {
    res.status(503).json({
      error: 'Shopify Admin API credentials are not configured. Set SHOPIFY_STORE_DOMAIN and SHOPIFY_ADMIN_ACCESS_TOKEN.',
    });
    return;
  }

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown> | undefined;
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId) as Record<string, unknown>[];

  try {
    const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    const apiUrl = `https://${cleanDomain}/admin/api/2025-01/orders.json`;
    await assertSafePublicHttpsUrl(apiUrl);

    const payload = {
      order: {
        email: String(order.customer_email),
        line_items: items.map((it) => ({
          title: String(it.product_name),
          sku: String(it.sku),
          quantity: Number(it.quantity),
          price: String(it.unit_price),
        })),
        shipping_address: {
          first_name: String(order.customer_name).split(' ')[0] || 'Customer',
          last_name: String(order.customer_name).split(' ').slice(1).join(' ') || 'NEXORA',
          address1: String(order.shipping_address),
          city: String(order.shipping_city),
          zip: String(order.shipping_postal),
          country: String(order.shipping_country),
          phone: String(order.customer_phone),
        },
        note: `Forwarded from NEXORA 3D Order ${String(order.order_number)}`,
      },
    };

    const shopifyRes = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'X-Shopify-Access-Token': token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const body = (await shopifyRes.json()) as { order?: { id?: number; name?: string }; errors?: unknown };
    if (!shopifyRes.ok || !body.order?.id) {
      res.status(502).json({ error: 'Shopify order forwarding failed.', details: body.errors });
      return;
    }

    const supplierOrderId = `SHP-${body.order.name || body.order.id}`;
    db.prepare("UPDATE orders SET supplier_order_id = ?, fulfillment_status = 'processing', updated_at = datetime('now') WHERE id = ?").run(
      supplierOrderId,
      orderId
    );
    db.prepare('INSERT INTO supplier_sync_logs (provider, action, status, details) VALUES (?, ?, ?, ?)').run(
      'Shopify Fulfillment',
      'Order Forwarding',
      'success',
      `Forwarded ${String(order.order_number)} as ${supplierOrderId}.`
    );

    res.json({ forwarded: true, supplierOrderId });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'Shopify forwarding error.' });
  }
});

// Public Shopify Storefront /products/<handle>.json importer (SSRF-hardened)
app.post('/api/dropshipping/import-shopify-json', requireAdmin, async (req, res) => {
  const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  const categorySlug = typeof req.body?.categorySlug === 'string' ? req.body.categorySlug.trim() : 'accessories';
  const modelType = typeof req.body?.modelType === 'string' ? req.body.modelType.trim() : 'powerbank';

  try {
    const safeUrl = await assertSafePublicHttpsUrl(rawUrl);
    if (!safeUrl.pathname.endsWith('.json')) {
      res.status(400).json({ error: 'URL must point to a documented Shopify product .json endpoint (e.g. https://store.com/products/item.json).' });
      return;
    }

    const fetchRes = await fetch(safeUrl.toString(), { headers: { Accept: 'application/json' } });
    if (!fetchRes.ok) {
      res.status(502).json({ error: `Remote feed returned HTTP ${fetchRes.status}.` });
      return;
    }

    const payload = (await fetchRes.json()) as {
      product?: {
        id: number;
        title: string;
        handle: string;
        vendor?: string;
        body_html?: string;
        variants?: Array<{ price?: string; compare_at_price?: string; sku?: string }>;
      };
    };

    if (!payload.product || !payload.product.title) {
      res.status(400).json({ error: 'Response does not match Shopify product JSON schema.' });
      return;
    }

    const p = payload.product;
    const v = p.variants?.[0];
    const price = Number(v?.price || 99);
    const slug = `import-${slugify(p.handle || p.title)}-${Math.floor(100 + Math.random() * 900)}`;
    const sku = v?.sku || `IMP-${String(p.id).slice(-6)}`;
    const cleanText = String(p.body_html || p.title).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

    const info = db
      .prepare(
        `INSERT INTO products (
          slug, name, brand, category_slug, price, compare_at_price, stock, sku, model_type,
          short_description, description, images_json, colors_json, specs_json, supplier_source, supplier_product_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        slug,
        p.title,
        p.vendor || safeUrl.hostname,
        categorySlug,
        price,
        v?.compare_at_price ? Number(v.compare_at_price) : null,
        25,
        sku,
        modelType,
        cleanText.slice(0, 140) || p.title,
        cleanText.slice(0, 800) || p.title,
        JSON.stringify([]),
        JSON.stringify([{ name: 'Standard', hex: '#374151' }]),
        JSON.stringify([{ label: 'Origin Store', value: safeUrl.hostname }]),
        `Shopify Feed (${safeUrl.hostname})`,
        String(p.id)
      );

    db.prepare('INSERT INTO supplier_sync_logs (provider, action, status, details) VALUES (?, ?, ?, ?)').run(
      'Shopify JSON Feed',
      'Product Import',
      'success',
      `Imported "${p.title}" from ${safeUrl.hostname}.`
    );

    const created = db
      .prepare('SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON c.slug = p.category_slug WHERE p.id = ?')
      .get(Number(info.lastInsertRowid)) as Record<string, unknown>;
    res.status(201).json(mapProductRow(created));
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to import supplier JSON URL.' });
  }
});

// ---------- VITE / STATIC SERVING ----------

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXORA 3D server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
