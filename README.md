# NEXORA 3D — Futuristic Electronics Store

Full-stack 3D interactive consumer electronics storefront and dropshipping operations platform built with React 19, Vite, Tailwind CSS v4, Three.js, GSAP, Motion, Express, and SQLite.

## Project Structure

- `server.ts` — Express server on port 3000 with Vite middleware, HMAC Bearer authentication, Stripe Checkout Session API integration, Shopify Admin API sync & order forwarding, and SQLite persistence.
- `src/db/database.ts` — SQLite schema initialization (`categories`, `products`, `reviews`, `users`, `orders`, `order_items`, `coupons`, `newsletter_subscribers`, `contact_messages`, `supplier_sync_logs`, `app_settings`) and catalog seeding.
- `src/three/proceduralModels.ts` — Multi-part composite PBR procedural 3D hardware builders (`smartphone`, `smartwatch`, `earbuds`, `headphones`, `controller`, `smarthome`, `powerbank`, `keyboard`) with exploded-view offset vectors and dynamic `CanvasTexture` displays.
- `src/three/webglUtils.ts` — Studio renderer factory, software-WebGL detection & frame pacing, `RoomEnvironment` PMREM lighting, and resource disposal.
- `src/components/three/` — `Hero3DCanvas`, `Product3DViewer` (360° OrbitControls, presets, explode slider), and `PageAmbient3D` (dedicated 3D animations per page).
- `src/pages/` — `HomePage`, `ShopPage`, `ProductDetailPage`, `CategoriesPage`, `CartPage`, `CheckoutPage`, `AboutPage`, `ContactPage`, `TrackOrderPage`, `AccountPage`, `AdminDashboardPage`.

## Installation & Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (see `.env.example`):
   - `STRIPE_SECRET_KEY`: Required for live Stripe Checkout verification.
   - `SHOPIFY_STORE_DOMAIN` & `SHOPIFY_ADMIN_ACCESS_TOKEN`: Optional for live Shopify catalog sync & order forwarding.
   - `ADMIN_PASSCODE`: Optional override for `/admin` access (otherwise claim via the first-run setup UI on `/admin`).
3. Start development server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   npm start
   ```
