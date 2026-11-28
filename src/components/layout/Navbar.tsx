import { Heart, Menu, Moon, Search, ShoppingBag, Sun, User, X } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../../context/StoreContext';

export function Navbar() {
  const {
    currentPath,
    navigate,
    theme,
    toggleTheme,
    cartCount,
    wishlist,
    setCartDrawerOpen,
    setSearchModalOpen,
    user,
  } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const cleanPath = currentPath.split('?')[0];
  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Shop', path: '/shop' },
    { label: 'Categories', path: '/categories' },
    { label: 'About', path: '/about' },
    { label: 'Contact', path: '/contact' },
  ];

  const handleLink = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#080A12]/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-element Brand wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLink('/');
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          NEXORA 3D
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navLinks.map((link) => {
            const active =
              link.path === '/'
                ? cleanPath === '/'
                : cleanPath === link.path || cleanPath.startsWith(`${link.path}/`);
            return (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(link.path);
                }}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {link.label}
                <span
                  className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full transition-transform duration-200 ${
                    active ? 'scale-x-100 bg-[#7C3AED] dark:bg-[#00C8FF]' : 'scale-x-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Compact right-side utility & commerce action icons */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            aria-label="Search products"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <Search className="h-4.5 w-4.5" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>

          <button
            type="button"
            onClick={() => handleLink('/account?tab=wishlist')}
            aria-label="Wishlist"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <Heart className="h-4.5 w-4.5" />
            {wishlist.length > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#7C3AED] px-1 text-[10px] font-semibold text-white tabular-nums">
                {wishlist.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label="Shopping cart"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <ShoppingBag className="h-4.5 w-4.5" />
            {cartCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#00C8FF] px-1 text-[10px] font-bold text-[#080A12] tabular-nums">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleLink('/account')}
            aria-label={user ? `Account (${user.name})` : 'Sign in or view account'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <User className="h-4.5 w-4.5" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#080A12] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(link.path);
                }}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/5"
              >
                {link.label}
              </a>
            ))}
            <div className="mt-2 flex items-center gap-3 border-t border-slate-200 dark:border-white/10 pt-3">
              <a
                href="/track"
                onClick={(e) => {
                  e.preventDefault();
                  handleLink('/track');
                }}
                className="text-xs font-medium text-[#7C3AED] dark:text-[#00C8FF]"
              >
                Track Order
              </a>
              <span className="text-slate-400">·</span>
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  handleLink('/admin');
                }}
                className="text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Admin Portal
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
