'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CatalogProduct, CatalogVariant } from './catalog';

export type CartItemKind = 'catalog' | 'glass' | 'custom';

export interface CartItem {
  key: string;
  productId: string;
  sku: string;
  name: string;
  slug: string;
  image?: string;
  variantId: string;
  variantLabel: string;
  quantity: number;
  kind: CartItemKind;
}

export type NewCartItem = Omit<CartItem, 'key'> & { key?: string };

interface CartContextValue {
  items: CartItem[];
  count: number;
  ready: boolean;
  addItems: (items: NewCartItem[]) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'hamsookala_cart_v1';
const MAX_QUANTITY = 100000;

function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_QUANTITY, Math.max(1, Math.floor(value)));
}

function itemKey(item: NewCartItem): string {
  return item.key || `${item.kind}:${item.productId}:${item.variantId || 'standard'}`;
}

function sanitize(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];
  const result: CartItem[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Partial<CartItem>;
    if (!item.productId || !item.sku || !item.name || !item.variantLabel) continue;
    const kind: CartItemKind = item.kind === 'glass' || item.kind === 'custom' ? item.kind : 'catalog';
    const normalized: NewCartItem = {
      productId: String(item.productId),
      sku: String(item.sku),
      name: String(item.name),
      slug: String(item.slug || item.sku),
      image: item.image ? String(item.image) : undefined,
      variantId: String(item.variantId || 'standard'),
      variantLabel: String(item.variantLabel),
      quantity: clampQuantity(Number(item.quantity) || 1),
      kind,
    };
    const key = itemKey(normalized);
    const existing = result.find((candidate) => candidate.key === key);
    if (existing) existing.quantity = clampQuantity(existing.quantity + normalized.quantity);
    else result.push({ ...normalized, key });
  }
  return result;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) setItems(sanitize(JSON.parse(stored)));
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    setReady(true);
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        try { setItems(sanitize(event.newValue ? JSON.parse(event.newValue) : [])); }
        catch { setItems([]); }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (ready) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, ready]);

  const addItems = useCallback((incoming: NewCartItem[]) => {
    if (!incoming.length) return;
    setItems((current) => {
      const next = [...current];
      for (const item of incoming) {
        const normalized: CartItem = { ...item, key: itemKey(item), quantity: clampQuantity(item.quantity) };
        const index = next.findIndex((candidate) => candidate.key === normalized.key);
        if (index >= 0) next[index] = { ...next[index], quantity: clampQuantity(next[index].quantity + normalized.quantity) };
        else next.push(normalized);
      }
      return next;
    });
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((current) => current.map((item) => item.key === key ? { ...item, quantity: clampQuantity(quantity) } : item));
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((current) => current.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const value = useMemo<CartContextValue>(() => ({
    items,
    count: items.reduce((total, item) => total + item.quantity, 0),
    ready,
    addItems,
    updateQuantity,
    removeItem,
    clearCart,
  }), [items, ready, addItems, updateQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider');
  return context;
}

export function variantKey(variant: CatalogVariant | undefined, index = 0): string {
  return String(variant?.id || variant?.label || variant?.name || `standard-${index}`);
}

export function variantLabel(variant: CatalogVariant | undefined, index = 0): string {
  return String(variant?.label || variant?.name || (index === 0 ? 'استاندارد' : `تنوع ${index + 1}`));
}

/** Build cart lines from the independent quantities selected for each variant. */
export function cartLinesForProduct(
  product: CatalogProduct,
  selections: Record<string, number>,
  kind: CartItemKind = product.categoryId === 'glass' || product.category?.slug === 'glass' ? 'glass' : 'catalog',
): NewCartItem[] {
  const variants = product.variants.length ? product.variants : [undefined];
  return variants.map((variant, index): NewCartItem | null => {
    const id = variantKey(variant, index);
    if (variant?.stockQuantity === 0) return null;
    const requested = Number(selections[id]);
    if (!Number.isFinite(requested) || requested < 1) return null;
    const quantity = clampQuantity(requested);
    return {
      productId: product.id,
      sku: product.sku,
      name: product.name,
      slug: product.slug || product.sku,
      image: product.images[0],
      variantId: id,
      variantLabel: variantLabel(variant, index),
      quantity,
      kind,
    };
  }).filter((item): item is NewCartItem => Boolean(item));
}

export function defaultVariantSelections(product: CatalogProduct, selectFirst = true): Record<string, number> {
  const variants = product.variants.length ? product.variants : [undefined];
  return Object.fromEntries(variants.map((variant, index) => [variantKey(variant, index), selectFirst && index === 0 ? 1 : 0]));
}
