import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  CartItem,
  Category,
  CurrencyCode,
  Product,
  ProductColorOption,
  User,
} from '../types/store';

interface StoreContextValue {
  currentPath: string;
  navigate: (path: string) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  products: Product[];
  categories: Category[];
  loadingCatalog: boolean;
  refreshCatalog: () => Promise<void>;
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number, color?: ProductColorOption) => void;
  updateCartQuantity: (productId: number, colorName: string, quantity: number) => void;
  removeFromCart: (productId: number, colorName: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  wishlist: number[];
  toggleWishlist: (productId: number) => void;
  recentlyViewed: number[];
  markViewed: (productId: number) => void;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  searchModalOpen: boolean;
  setSearchModalOpen: (open: boolean) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (p: Product | null) => void;
  user: User | null;
  authToken: string | null;
  setAuthSession: (token: string | null, user: User | null) => void;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window === 'undefined') return '/';
    return window.location.pathname + window.location.search;
  });

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window === 'undefined') return 'dark';
    const saved = window.localStorage.getItem('nexora_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    if (typeof window === 'undefined') return 'USD';
    const saved = window.localStorage.getItem('nexora_currency') as CurrencyCode | null;
    return saved && ['USD', 'GBP', 'CAD', 'AUD'].includes(saved) ? saved : 'USD';
  });

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem('nexora_cart');
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<number[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem('nexora_wishlist');
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [recentlyViewed, setRecentlyViewed] = useState<number[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem('nexora_viewed');
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  // Security rule: keep auth & admin Bearer tokens strictly in React memory (never localStorage)
  const [user, setUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('nexora_theme', theme);
  }, [theme]);

  useEffect(() => {
    window.localStorage.setItem('nexora_currency', currency);
  }, [currency]);

  useEffect(() => {
    window.localStorage.setItem('nexora_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    window.localStorage.setItem('nexora_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    window.localStorage.setItem('nexora_viewed', JSON.stringify(recentlyViewed));
  }, [recentlyViewed]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path);
      setCurrentPath(path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const refreshCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [prodRes, catRes] = await Promise.all([fetch('/api/products'), fetch('/api/categories')]);
      if (prodRes.ok) {
        const prodData = (await prodRes.json()) as Product[];
        setProducts(prodData);
      }
      if (catRes.ok) {
        const catData = (await catRes.json()) as Category[];
        setCategories(catData);
      }
    } catch (err) {
      console.error('Failed to load catalog:', err);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  const addToCart = useCallback((product: Product, quantity = 1, color?: ProductColorOption) => {
    const chosenColor = color || product.colors[0] || { name: 'Standard', hex: '#8E9299' };
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.product.id === product.id && item.selectedColor.name === chosenColor.name
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(product.stock || 20, next[idx].quantity + quantity),
        };
        return next;
      }
      return [...prev, { product, quantity, selectedColor: chosenColor }];
    });
    setCartDrawerOpen(true);
  }, []);

  const updateCartQuantity = useCallback((productId: number, colorName: string, quantity: number) => {
    setCart((prev) => {
      if (quantity <= 0) {
        return prev.filter((it) => !(it.product.id === productId && it.selectedColor.name === colorName));
      }
      return prev.map((it) =>
        it.product.id === productId && it.selectedColor.name === colorName ? { ...it, quantity } : it
      );
    });
  }, []);

  const removeFromCart = useCallback((productId: number, colorName: string) => {
    setCart((prev) => prev.filter((it) => !(it.product.id === productId && it.selectedColor.name === colorName)));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback((productId: number) => {
    setWishlist((prev) => (prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]));
  }, []);

  const markViewed = useCallback((productId: number) => {
    setRecentlyViewed((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 6));
  }, []);

  const setAuthSession = useCallback((token: string | null, nextUser: User | null) => {
    setAuthToken(token);
    setUser(nextUser);
  }, []);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        currentPath,
        navigate,
        theme,
        toggleTheme,
        currency,
        setCurrency,
        products,
        categories,
        loadingCatalog,
        refreshCatalog,
        cart,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotal,
        wishlist,
        toggleWishlist,
        recentlyViewed,
        markViewed,
        cartDrawerOpen,
        setCartDrawerOpen,
        searchModalOpen,
        setSearchModalOpen,
        quickViewProduct,
        setQuickViewProduct,
        user,
        authToken,
        setAuthSession,
        adminToken,
        setAdminToken,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
