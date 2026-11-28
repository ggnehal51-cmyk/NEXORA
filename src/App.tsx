import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { CartDrawer } from './components/cart/CartDrawer';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { SearchModal } from './components/layout/SearchModal';
import { QuickViewModal } from './components/product/QuickViewModal';
import { StoreProvider, useStore } from './context/StoreContext';
import { AboutPage } from './pages/AboutPage';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CartPage } from './pages/CartPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';
import { TrackOrderPage } from './pages/TrackOrderPage';

function AppShell() {
  const { currentPath } = useStore();
  const cleanPath = currentPath.split('?')[0];
  const [bootDone, setBootDone] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setBootDone(true), 420);
    return () => window.clearTimeout(id);
  }, []);

  const renderRoute = () => {
    if (cleanPath === '/' || cleanPath === '') return <HomePage />;
    if (cleanPath === '/shop') return <ShopPage />;
    if (cleanPath.startsWith('/product/')) {
      const slug = cleanPath.replace('/product/', '').replace(/\/$/, '');
      return <ProductDetailPage slug={slug} />;
    }
    if (cleanPath === '/categories') return <CategoriesPage />;
    if (cleanPath.startsWith('/categories/')) {
      const slug = cleanPath.replace('/categories/', '').replace(/\/$/, '');
      return <CategoriesPage activeSlug={slug} />;
    }
    if (cleanPath === '/cart') return <CartPage />;
    if (cleanPath === '/checkout') return <CheckoutPage />;
    if (cleanPath === '/about') return <AboutPage />;
    if (cleanPath === '/contact') return <ContactPage />;
    if (cleanPath === '/track') return <TrackOrderPage />;
    if (cleanPath === '/account') return <AccountPage />;
    if (cleanPath === '/admin') return <AdminDashboardPage />;
    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 dark:bg-[#080A12] dark:text-slate-100 transition-colors duration-200">
      {/* Brief animated loading accent bar on initial boot without obscuring content */}
      {!bootDone && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 z-50 h-0.5 bg-gradient-to-r from-[#7C3AED] via-[#00C8FF] to-[#7C3AED]"
        />
      )}

      <Navbar />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={cleanPath}
            initial={{ opacity: 0.92, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0.92 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderRoute()}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer />

      <CartDrawer />
      <SearchModal />
      <QuickViewModal />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
