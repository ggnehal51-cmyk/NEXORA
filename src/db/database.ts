import Database from 'better-sqlite3';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'nexora.db');
export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      description TEXT NOT NULL,
      accent_hex TEXT NOT NULL,
      model_type TEXT NOT NULL,
      hero_image TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      category_slug TEXT NOT NULL,
      price REAL NOT NULL,
      compare_at_price REAL,
      rating REAL NOT NULL DEFAULT 4.8,
      review_count INTEGER NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 25,
      sku TEXT UNIQUE NOT NULL,
      model_type TEXT NOT NULL,
      featured INTEGER NOT NULL DEFAULT 0,
      trending INTEGER NOT NULL DEFAULT 0,
      best_seller INTEGER NOT NULL DEFAULT 0,
      short_description TEXT NOT NULL,
      description TEXT NOT NULL,
      images_json TEXT NOT NULL,
      colors_json TEXT NOT NULL,
      specs_json TEXT NOT NULL,
      supplier_source TEXT NOT NULL DEFAULT 'NEXORA Direct',
      supplier_product_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      author_location TEXT NOT NULL,
      rating INTEGER NOT NULL,
      title TEXT NOT NULL,
      comment TEXT NOT NULL,
      verified_purchase INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      country TEXT NOT NULL DEFAULT 'United States',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      user_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      shipping_city TEXT NOT NULL,
      shipping_postal TEXT NOT NULL,
      shipping_country TEXT NOT NULL,
      shipping_method TEXT NOT NULL,
      subtotal REAL NOT NULL,
      shipping_cost REAL NOT NULL,
      discount_amount REAL NOT NULL DEFAULT 0,
      coupon_code TEXT,
      total REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      payment_status TEXT NOT NULL DEFAULT 'awaiting_gateway',
      payment_gateway TEXT NOT NULL DEFAULT 'stripe',
      gateway_session_id TEXT,
      fulfillment_status TEXT NOT NULL DEFAULT 'pending',
      tracking_number TEXT,
      carrier TEXT,
      supplier_order_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      sku TEXT NOT NULL,
      color_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      discount_percent REAL NOT NULL,
      min_subtotal REAL NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS supplier_sync_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider TEXT NOT NULL,
      action TEXT NOT NULL,
      status TEXT NOT NULL,
      details TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const categoryCount = (db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number }).c;
  if (categoryCount === 0) {
    seedCategories();
  }

  const productCount = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
  if (productCount === 0) {
    seedProducts();
  }

  const couponCount = (db.prepare('SELECT COUNT(*) as c FROM coupons').get() as { c: number }).c;
  if (couponCount === 0) {
    const insertCoupon = db.prepare('INSERT INTO coupons (code, discount_percent, min_subtotal, active) VALUES (?, ?, ?, 1)');
    insertCoupon.run('NEXORA10', 10, 100);
    insertCoupon.run('FUTURE20', 20, 400);
    insertCoupon.run('GLOBAL15', 15, 250);
  }

  const orderCount = (db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number }).c;
  if (orderCount === 0) {
    seedSampleTrackableOrders();
  }
}

function seedCategories() {
  const insert = db.prepare(`
    INSERT INTO categories (slug, name, tagline, description, accent_hex, model_type, hero_image)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const categories = [
    [
      'smartphones',
      'Smartphones',
      'Grade-5 titanium computing',
      'Flagship edge-to-edge LTPO OLED devices engineered with neural silicon and sapphire optical arrays.',
      '#7C3AED',
      'smartphone',
      '/src/assets/images/hero_nexora_smartphone_1795876742335.jpg',
    ],
    [
      'smart-watches',
      'Smart Watches',
      'Precision biometric horology',
      'Machined titanium wearables combining sapphire crystal durability with continuous clinical-grade telemetry.',
      '#00C8FF',
      'smartwatch',
      '/src/assets/images/product_smartwatch_titanium_1795876743208.jpg',
    ],
    [
      'headphones',
      'Headphones & Audio',
      'Lossless spatial acoustics',
      'Translucent wireless earbuds and CNC-milled studio headphones tuned for reference-grade spatial sound.',
      '#7C3AED',
      'headphones',
      '/src/assets/images/product_headphones_studio_1795876744375.jpg',
    ],
    [
      'gaming-gadgets',
      'Gaming Gadgets',
      'Zero-latency tactile control',
      'Hall-effect wireless controllers, low-profile mechanical decks, and high-polling competitive peripherals.',
      '#00C8FF',
      'controller',
      '/src/assets/images/product_gaming_controller_1795876744370.jpg',
    ],
    [
      'smart-home',
      'Smart Home',
      'Ambient acoustic architecture',
      'Matter-native ambient hubs, acoustic speakers, and autonomous climate nodes sculpted in anodized aluminum.',
      '#7C3AED',
      'smarthome',
      '/src/assets/images/product_smarthome_hub_1795876744593.jpg',
    ],
    [
      'accessories',
      'Accessories & Power',
      'GaN power & portable tools',
      'High-wattage GaN power cores, magnetic docks, mechanical travel keyboards, and modular desktop gear.',
      '#00C8FF',
      'powerbank',
      '/src/assets/images/product_earbuds_transparent_1795876743297.jpg',
    ],
  ];

  const tx = db.transaction(() => {
    for (const row of categories) insert.run(...row);
  });
  tx();
}

function seedProducts() {
  const insert = db.prepare(`
    INSERT INTO products (
      slug, name, brand, category_slug, price, compare_at_price, rating, review_count,
      stock, sku, model_type, featured, trending, best_seller,
      short_description, description, images_json, colors_json, specs_json, supplier_source
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const products = [
    {
      slug: 'nexora-x1-titanium',
      name: 'NEXORA X1 Titanium',
      brand: 'NEXORA Labs',
      categorySlug: 'smartphones',
      price: 1199,
      compareAtPrice: 1299,
      rating: 4.9,
      reviewCount: 3,
      stock: 34,
      sku: 'NX-PHN-001',
      modelType: 'smartphone',
      featured: 1,
      trending: 1,
      bestSeller: 1,
      shortDescription: '6.8" 120Hz LTPO OLED · Grade-5 Titanium · Triple 50MP Periscope Optics',
      description:
        'Precision-milled from aerospace Grade-5 titanium, the NEXORA X1 Titanium delivers a 2600-nit LTPO OLED canvas, dedicated neural ISP, and 65W magnetic GaN fast charging in a 7.4mm chassis.',
      images: ['/src/assets/images/hero_nexora_smartphone_1795876742335.jpg'],
      colors: [
        { name: 'Raw Titanium', hex: '#8E9299' },
        { name: 'Obsidian Black', hex: '#141720' },
        { name: 'Electric Violet', hex: '#7C3AED' },
      ],
      specs: [
        { label: 'Display', value: '6.8" LTPO AMOLED 1-120Hz' },
        { label: 'Processor', value: '3nm Neural Octa-Core 4.1GHz' },
        { label: 'Chassis', value: 'Grade-5 Brushed Titanium & Ceramic' },
        { label: 'Storage', value: '512GB NVMe UFS 4.0' },
        { label: 'Battery', value: '5200mAh · 65W Wired / 30W MagCharge' },
      ],
    },
    {
      slug: 'chronos-ultra-watch-s3',
      name: 'Chronos Ultra Watch S3',
      brand: 'NEXORA Horology',
      categorySlug: 'smart-watches',
      price: 499,
      compareAtPrice: 549,
      rating: 4.9,
      reviewCount: 2,
      stock: 42,
      sku: 'NX-WCH-002',
      modelType: 'smartwatch',
      featured: 1,
      trending: 1,
      bestSeller: 1,
      shortDescription: 'Sapphire Crystal · Dual-Frequency GPS · 14-Day Titanium Endurance',
      description:
        'Engineered for expedition and studio wear alike, Chronos Ultra Watch S3 pairs a flat sapphire lens with an optical ECG/SpO2 sensor array and dual-band L1+L5 satellite tracking.',
      images: ['/src/assets/images/product_smartwatch_titanium_1795876743208.jpg'],
      colors: [
        { name: 'Brushed Titanium', hex: '#A3A8B0' },
        { name: 'Stealth Carbon', hex: '#1E222B' },
        { name: 'Arctic Ice', hex: '#00C8FF' },
      ],
      specs: [
        { label: 'Case Material', value: '47mm Sandblasted Titanium' },
        { label: 'Glass', value: 'Flat Sapphire Crystal' },
        { label: 'Water Resistance', value: '100m / EN13319 Dive Rated' },
        { label: 'Battery Life', value: 'Up to 14 Days' },
        { label: 'Sensors', value: 'ECG, HRV, Skin Temp, Barometer' },
      ],
    },
    {
      slug: 'aether-pods-prism',
      name: 'Aether Pods Prism ANC',
      brand: 'NEXORA Acoustics',
      categorySlug: 'headphones',
      price: 229,
      compareAtPrice: 269,
      rating: 4.8,
      reviewCount: 2,
      stock: 68,
      sku: 'NX-AUD-003',
      modelType: 'earbuds',
      featured: 1,
      trending: 1,
      bestSeller: 1,
      shortDescription: 'Translucent Polycarbonate Case · 48dB Hybrid ANC · LDAC Lossless',
      description:
        'Showcasing exposed copper Qi induction coils inside a smoked translucent case, Aether Pods Prism combine 11mm beryllium dynamic drivers with adaptive 48dB active noise cancellation.',
      images: ['/src/assets/images/product_earbuds_transparent_1795876743297.jpg'],
      colors: [
        { name: 'Smoked Translucent', hex: '#383E4A' },
        { name: 'Glacier Clear', hex: '#D8DEE9' },
        { name: 'Neon Blue Edition', hex: '#00C8FF' },
      ],
      specs: [
        { label: 'Drivers', value: '11mm Beryllium Dynamic' },
        { label: 'Noise Control', value: '48dB Adaptive Hybrid ANC' },
        { label: 'Codecs', value: 'LDAC, AAC, SBC, LC3' },
        { label: 'Playback', value: '9h Buds / 40h Total with Case' },
        { label: 'Protection', value: 'IP55 Dust & Sweat Resistant' },
      ],
    },
    {
      slug: 'sonus-reference-one',
      name: 'Sonus Reference One',
      brand: 'NEXORA Acoustics',
      categorySlug: 'headphones',
      price: 549,
      compareAtPrice: 599,
      rating: 4.9,
      reviewCount: 2,
      stock: 21,
      sku: 'NX-AUD-004',
      modelType: 'headphones',
      featured: 1,
      trending: 0,
      bestSeller: 1,
      shortDescription: '45mm Planar Magnetic · Anodized Aluminum Yokes · USB-C 24-bit DAC',
      description:
        'Crafted with CNC-anodized aluminum earcups and breathable lambskin memory foam, Sonus Reference One renders ultra-low distortion spatial sound over wireless lossless or direct 24-bit/192kHz USB-C.',
      images: ['/src/assets/images/product_headphones_studio_1795876744375.jpg'],
      colors: [
        { name: 'Anodized Silver', hex: '#C7CCD4' },
        { name: 'Graphite Slate', hex: '#2B303B' },
        { name: 'Deep Indigo', hex: '#4C1D95' },
      ],
      specs: [
        { label: 'Transducer', value: '45mm Planar Magnetic' },
        { label: 'Frequency Response', value: '8Hz – 45kHz' },
        { label: 'Connectivity', value: 'Bluetooth 5.4 + Lossless USB-C' },
        { label: 'Battery', value: '50 Hours with ANC Active' },
        { label: 'Weight', value: '310g Balanced Aluminum Frame' },
      ],
    },
    {
      slug: 'vortex-pro-hall-controller',
      name: 'Vortex Pro Hall Controller',
      brand: 'NEXORA Play',
      categorySlug: 'gaming-gadgets',
      price: 169,
      compareAtPrice: 199,
      rating: 4.8,
      reviewCount: 1,
      stock: 54,
      sku: 'NX-GAM-005',
      modelType: 'controller',
      featured: 1,
      trending: 1,
      bestSeller: 0,
      shortDescription: 'Zero-Drift Hall Thumbsticks · 1000Hz Wireless · Micro-Switch Triggers',
      description:
        'Built for competitive precision with zero-deadzone magnetic Hall-effect sticks, instant hair-trigger mechanical locks, four remappable aluminum rear paddles, and 1000Hz 2.4GHz wireless telemetry.',
      images: ['/src/assets/images/product_gaming_controller_1795876744370.jpg'],
      colors: [
        { name: 'Matte Obsidian', hex: '#181B24' },
        { name: 'Electric Violet', hex: '#7C3AED' },
        { name: 'Lunar White', hex: '#E5E7EB' },
      ],
      specs: [
        { label: 'Thumbsticks', value: 'CNC Aluminum Hall-Effect (Zero Drift)' },
        { label: 'Polling Rate', value: '1000Hz 2.4GHz & Wired USB-C' },
        { label: 'Triggers', value: 'Dual-Stage Optical / Analog' },
        { label: 'Compatibility', value: 'PC, macOS, SteamOS, iOS, Android' },
        { label: 'Battery', value: '32 Hours + Magnetic Dock Support' },
      ],
    },
    {
      slug: 'halo-core-smart-hub',
      name: 'Halo Core Ambient Hub',
      brand: 'NEXORA Home',
      categorySlug: 'smart-home',
      price: 329,
      compareAtPrice: 379,
      rating: 4.7,
      reviewCount: 1,
      stock: 29,
      sku: 'NX-HOM-006',
      modelType: 'smarthome',
      featured: 1,
      trending: 1,
      bestSeller: 0,
      shortDescription: 'Thread & Matter Border Router · 360° Waveguide Audio · Room Radar',
      description:
        'An architectural home intelligence centerpiece machined from solid charcoal aluminum. Features a 360-degree acoustic waveguide, millimeter-wave presence sensing, and native Matter/Thread orchestration.',
      images: ['/src/assets/images/product_smarthome_hub_1795876744593.jpg'],
      colors: [
        { name: 'Charcoal Aluminum', hex: '#2E323B' },
        { name: 'Raw Silver', hex: '#B4B9C2' },
        { name: 'Cyan Halo Edition', hex: '#00C8FF' },
      ],
      specs: [
        { label: 'Protocols', value: 'Matter, Thread, Zigbee 3.0, Wi-Fi 7' },
        { label: 'Acoustics', value: '4" Neodymium Woofer + 3 Tweeters' },
        { label: 'Sensors', value: 'mmWave Presence, Temp, Humidity, Lux' },
        { label: 'Privacy', value: 'Hardware Microphone Disconnect Switch' },
        { label: 'Finish', value: 'Bead-Blasted Anodized Aluminum' },
      ],
    },
    {
      slug: 'volt-gan-140-power-core',
      name: 'Volt 140W GaN Telemetry Core',
      brand: 'NEXORA Power',
      categorySlug: 'accessories',
      price: 129,
      compareAtPrice: 149,
      rating: 4.9,
      reviewCount: 1,
      stock: 85,
      sku: 'NX-ACC-007',
      modelType: 'powerbank',
      featured: 0,
      trending: 1,
      bestSeller: 1,
      shortDescription: '27,000mAh Airline-Safe · Live OLED Wattage Readout · Dual 140W PD 3.1',
      description:
        'Power workstations, tablets, and flagship phones simultaneously with real-time per-port voltage and thermal telemetry displayed on a crisp sapphire-coated OLED window.',
      images: [],
      colors: [
        { name: 'Space Titanium', hex: '#4B5563' },
        { name: 'Obsidian Matte', hex: '#111827' },
        { name: 'Cyber Cyan', hex: '#00C8FF' },
      ],
      specs: [
        { label: 'Capacity', value: '27,000mAh / 99.9Wh (TSA Approved)' },
        { label: 'Max Output', value: '140W USB-C PD 3.1 EPR' },
        { label: 'Ports', value: '2x USB-C PD + 1x USB-A QC' },
        { label: 'Telemetry', value: 'Live OLED Watt/Temp/Cycle Monitor' },
        { label: 'Recharge Time', value: '45 Minutes (0-80% at 140W)' },
      ],
    },
    {
      slug: 'kinetix-75-lowprofile-deck',
      name: 'Kinetix 75 CNC Mechanical Deck',
      brand: 'NEXORA Compute',
      categorySlug: 'gaming-gadgets',
      price: 249,
      compareAtPrice: 289,
      rating: 4.8,
      reviewCount: 1,
      stock: 38,
      sku: 'NX-GAM-008',
      modelType: 'keyboard',
      featured: 0,
      trending: 1,
      bestSeller: 0,
      shortDescription: 'Gasket-Mount 6063 Aluminum · Tri-Mode Wireless · Knurled Rotary Encoder',
      description:
        'A sculpted 75% low-profile mechanical keyboard milled from solid 6063 aluminum with hot-swappable tactile switches, PBT doubleshot keycaps, and a precision damped brass volume dial.',
      images: [],
      colors: [
        { name: 'Anodized Slate', hex: '#242936' },
        { name: 'Silver Frost', hex: '#D1D5DB' },
        { name: 'Ultraviolet Accent', hex: '#7C3AED' },
      ],
      specs: [
        { label: 'Layout', value: '75% Compact (84 Keys + Rotary Dial)' },
        { label: 'Chassis', value: 'CNC 6063 Aluminum, Gasket Mount' },
        { label: 'Switches', value: 'Hot-Swappable Linear / Tactile Low-Profile' },
        { label: 'Connectivity', value: '2.4GHz (1000Hz), Bluetooth 5.3, USB-C' },
        { label: 'Battery', value: '4000mAh (180 Hours Backlight Off)' },
      ],
    },
    {
      slug: 'nexora-fold-air-5g',
      name: 'NEXORA Fold Air 5G',
      brand: 'NEXORA Labs',
      categorySlug: 'smartphones',
      price: 1599,
      compareAtPrice: 1749,
      rating: 4.8,
      reviewCount: 1,
      stock: 16,
      sku: 'NX-PHN-009',
      modelType: 'smartphone',
      featured: 0,
      trending: 0,
      bestSeller: 0,
      shortDescription: 'Zero-Gap Titanium Hinge · Dual LTPO Screens · Desktop Continuity',
      description:
        'Unfolding to an ultra-thin 4.5mm 7.9-inch workspace canvas, NEXORA Fold Air 5G uses a liquid-metal hinge engineered for 400,000 folds with seamless multi-window hardware acceleration.',
      images: ['/src/assets/images/hero_nexora_smartphone_1795876742335.jpg'],
      colors: [
        { name: 'Carbon Titanium', hex: '#27272A' },
        { name: 'Platinum Silver', hex: '#CBD5E1' },
      ],
      specs: [
        { label: 'Inner Display', value: '7.9" 120Hz Ultra-Thin Glass OLED' },
        { label: 'Cover Display', value: '6.4" 120Hz Ceramic Shield' },
        { label: 'Folded Thickness', value: '9.2mm Ultra-Slim Profile' },
        { label: 'Memory', value: '16GB LPDDR5X · 1TB Storage' },
      ],
    },
    {
      slug: 'pulse-watch-air-ceramic',
      name: 'Pulse Watch Air Ceramic',
      brand: 'NEXORA Horology',
      categorySlug: 'smart-watches',
      price: 349,
      compareAtPrice: 399,
      rating: 4.7,
      reviewCount: 1,
      stock: 47,
      sku: 'NX-WCH-010',
      modelType: 'smartwatch',
      featured: 0,
      trending: 0,
      bestSeller: 0,
      shortDescription: 'Zirconia Ceramic Unibody · Sleep & Recovery AI · 7-Day Battery',
      description:
        'Featherweight sintered zirconia ceramic meets an edge-less curved AMOLED bezel for continuous circadian recovery tracking and contactless global transit.',
      images: ['/src/assets/images/product_smartwatch_titanium_1795876743208.jpg'],
      colors: [
        { name: 'Ceramic Obsidian', hex: '#1F2937' },
        { name: 'Porcelain White', hex: '#F3F4F6' },
      ],
      specs: [
        { label: 'Body', value: '43mm Sintered Zirconia Ceramic' },
        { label: 'Display', value: '1.45" Always-On LTPO AMOLED' },
        { label: 'Battery', value: '7 Days · 30-Min Rapid Charge' },
        { label: 'Water Rating', value: '50m / 5 ATM' },
      ],
    },
    {
      slug: 'lumina-climate-node-duo',
      name: 'Lumina Air & Climate Node',
      brand: 'NEXORA Home',
      categorySlug: 'smart-home',
      price: 189,
      compareAtPrice: 219,
      rating: 4.8,
      reviewCount: 1,
      stock: 52,
      sku: 'NX-HOM-011',
      modelType: 'smarthome',
      featured: 0,
      trending: 0,
      bestSeller: 0,
      shortDescription: 'Laser VOC & PM2.5 Array · Whisper HEPA · Ambient Halo Indicator',
      description:
        'Compact desktop air purification and environmental sensing node featuring whisper-quiet brushless airflow and laser particulate detection over Matter.',
      images: ['/src/assets/images/product_smarthome_hub_1795876744593.jpg'],
      colors: [
        { name: 'Matte Graphite', hex: '#374151' },
        { name: 'Pure Chalk', hex: '#E5E7EB' },
      ],
      specs: [
        { label: 'Filtration', value: '360° True HEPA H13 + Carbon' },
        { label: 'Noise Floor', value: '19 dBA Sleep Mode' },
        { label: 'Sensors', value: 'PM2.5, VOC, CO2 Equivalent' },
        { label: 'Integration', value: 'Matter, HomeKit, Google Home' },
      ],
    },
    {
      slug: 'nexus-thunderbolt-dock-pro',
      name: 'Nexus Thunderbolt 5 Dock Pro',
      brand: 'NEXORA Compute',
      categorySlug: 'accessories',
      price: 299,
      compareAtPrice: 349,
      rating: 4.9,
      reviewCount: 1,
      stock: 31,
      sku: 'NX-ACC-012',
      modelType: 'powerbank',
      featured: 0,
      trending: 1,
      bestSeller: 0,
      shortDescription: '120Gbps Bandwidth · Dual 8K Display · 140W Host Charging · 2.5GbE',
      description:
        'Single-cable studio desktop expansion milled from finned thermal aluminum. Supports dual 6K/8K displays, NVMe M.2 internal expansion bay, and 2.5Gbps Ethernet.',
      images: [],
      colors: [
        { name: 'Space Gray', hex: '#475569' },
        { name: 'Silver Aluminum', hex: '#CBD5E1' },
      ],
      specs: [
        { label: 'Host Link', value: 'Thunderbolt 5 (120Gbps Boost)' },
        { label: 'Host Power', value: '140W Sustained Delivery' },
        { label: 'Storage Bay', value: 'Internal PCIe Gen4 M.2 NVMe' },
        { label: 'Ports', value: '4x TB5, 3x USB-A 10Gbps, SD 4.0, 2.5GbE' },
      ],
    },
  ];

  const insertReview = db.prepare(`
    INSERT INTO reviews (product_id, author_name, author_location, rating, title, comment, verified_purchase)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `);

  const tx = db.transaction(() => {
    for (const p of products) {
      const result = insert.run(
        p.slug,
        p.name,
        p.brand,
        p.categorySlug,
        p.price,
        p.compareAtPrice,
        p.rating,
        p.reviewCount,
        p.stock,
        p.sku,
        p.modelType,
        p.featured,
        p.trending,
        p.bestSeller,
        p.shortDescription,
        p.description,
        JSON.stringify(p.images),
        JSON.stringify(p.colors),
        JSON.stringify(p.specs),
        'NEXORA Global Logistics'
      );
      const productId = Number(result.lastInsertRowid);
      if (p.slug === 'nexora-x1-titanium') {
        insertReview.run(productId, 'Marcus Vance', 'San Francisco, USA', 5, 'Machined like a precision camera', 'The Grade-5 titanium rails and matte ceramic back feel phenomenal. Arrived in 3 days with full tracking.');
        insertReview.run(productId, 'Elena Rostova', 'London, UK', 5, 'Display brightness is unreal', 'Using it outdoors in bright daylight is effortless, and the battery comfortably lasts two full workdays.');
        insertReview.run(productId, 'Liam Takahashi', 'Toronto, Canada', 5, 'Zero bloat, razor-sharp optics', 'Periscope zoom holds detail at 5x without oversharpening.');
      } else if (p.slug === 'chronos-ultra-watch-s3') {
        insertReview.run(productId, 'Clara Bennett', 'Sydney, Australia', 5, 'Survived alpine trails without a scratch', 'Dual-band GPS locked instantly in dense canyon cover and battery dropped only 9% over a 12-hour trek.');
        insertReview.run(productId, 'Devon Patel', 'New York, USA', 5, 'Refined enough for the studio', 'Minimal watchface typography and crisp crown haptics.');
      } else if (p.slug === 'aether-pods-prism') {
        insertReview.run(productId, 'Noah Lindqvist', 'Vancouver, Canada', 5, 'Translucent engineering done right', 'You can actually see the induction coil and internal PCB. ANC cuts subway rumble effortlessly.');
        insertReview.run(productId, 'Hannah Kim', 'Melbourne, Australia', 5, 'Tight bass and effortless multipoint', 'Switches cleanly between workstation and phone.');
      } else if (p.slug === 'sonus-reference-one') {
        insertReview.run(productId, 'Julian Mercer', 'Austin, USA', 5, 'Planar clarity without studio bulk', 'USB-C 24-bit mode rivals my desktop DAC amp setup.');
        insertReview.run(productId, 'Sophia Wright', 'Manchester, UK', 5, 'All-day comfort', 'Clamping force is balanced and earpads stay cool.');
      } else {
        insertReview.run(productId, 'Alexei Novak', 'Seattle, USA', 5, 'Solid industrial build quality', 'Precision packaging, immediate pairing, and dependable international courier delivery.');
      }
    }
  });
  tx();
}

function seedSampleTrackableOrders() {
  const insertOrder = db.prepare(`
    INSERT INTO orders (
      order_number, customer_name, customer_email, customer_phone,
      shipping_address, shipping_city, shipping_postal, shipping_country, shipping_method,
      subtotal, shipping_cost, discount_amount, coupon_code, total, currency,
      payment_status, payment_gateway, fulfillment_status, tracking_number, carrier
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertItem = db.prepare(`
    INSERT INTO order_items (order_id, product_id, product_name, sku, color_name, quantity, unit_price)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const tx = db.transaction(() => {
    const o1 = insertOrder.run(
      'NX-2026-8412',
      'Marcus Vance',
      'marcus@example.com',
      '+1 415-555-0148',
      '420 Mission St, Suite 800',
      'San Francisco',
      '94105',
      'United States',
      'express',
      1199,
      0,
      0,
      null,
      1199,
      'USD',
      'paid',
      'stripe',
      'in_transit',
      'DHL-8849201944',
      'DHL Express Global'
    );
    insertItem.run(Number(o1.lastInsertRowid), 1, 'NEXORA X1 Titanium', 'NX-PHN-001', 'Raw Titanium', 1, 1199);

    const o2 = insertOrder.run(
      'NX-2026-9034',
      'Elena Rostova',
      'elena@example.co.uk',
      '+44 20 7946 0921',
      '18 Clerkenwell Green',
      'London',
      'EC1R 0DP',
      'United Kingdom',
      'priority',
      728,
      25,
      72.8,
      'NEXORA10',
      680.2,
      'USD',
      'paid',
      'stripe',
      'delivered',
      'FDX-7719204512',
      'FedEx International Priority'
    );
    insertItem.run(Number(o2.lastInsertRowid), 2, 'Chronos Ultra Watch S3', 'NX-WCH-002', 'Brushed Titanium', 1, 499);
    insertItem.run(Number(o2.lastInsertRowid), 3, 'Aether Pods Prism ANC', 'NX-AUD-003', 'Smoked Translucent', 1, 229);
  });
  tx();
}

export function mapProductRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name: String(row.name),
    brand: String(row.brand),
    categorySlug: String(row.category_slug),
    categoryName: String(row.category_name || row.category_slug),
    price: Number(row.price),
    compareAtPrice: row.compare_at_price !== null && row.compare_at_price !== undefined ? Number(row.compare_at_price) : null,
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    stock: Number(row.stock),
    sku: String(row.sku),
    modelType: String(row.model_type),
    featured: Boolean(row.featured),
    trending: Boolean(row.trending),
    bestSeller: Boolean(row.best_seller),
    shortDescription: String(row.short_description),
    description: String(row.description),
    images: JSON.parse(String(row.images_json || '[]')),
    colors: JSON.parse(String(row.colors_json || '[]')),
    specs: JSON.parse(String(row.specs_json || '[]')),
    supplierSource: String(row.supplier_source || 'NEXORA Direct'),
    supplierProductId: row.supplier_product_id ? String(row.supplier_product_id) : null,
    createdAt: String(row.created_at),
  };
}
