import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { CartItem } from "@/types";

const CART_STORAGE_KEY = "svsvr_cart_v1";

export function getCartItemKey(
  item: Pick<CartItem, "priceId" | "unitName" | "sizeLabel">
): string {
  return `${item.priceId}:${item.unitName.toLowerCase()}:${item.sizeLabel.trim().toLowerCase()}`;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (item: CartItem) => void;
  addManyToCart: (newItems: CartItem[]) => void;
  updateQuantity: (itemKey: string, quantity: number) => void;
  removeFromCart: (itemKey: string) => void;
  clearCart: () => void;
  totalLines: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      ...item,
      priceUnit: item.priceUnit || "Kg",
    }));
  } catch {
    return [];
  }
}

function mergeCartItems(prev: CartItem[], additions: CartItem[]): CartItem[] {
  const next = [...prev];
  for (const newItem of additions) {
    const targetKey = getCartItemKey(newItem);
    const idx = next.findIndex((i) => getCartItemKey(i) === targetKey);
    if (idx >= 0) {
      const nextQty = Math.round((next[idx].quantity + newItem.quantity) * 100) / 100;
      const isSameAsPriceUnit =
        !newItem.customSize &&
        newItem.unitName.toLowerCase() === (newItem.priceUnit || "Kg").toLowerCase();
      const cappedQty =
        isSameAsPriceUnit && newItem.stockQty !== null && newItem.stockQty !== undefined
          ? Math.min(nextQty, newItem.stockQty)
          : nextQty;
      next[idx] = { ...newItem, quantity: cappedQty };
    } else {
      next.push(newItem);
    }
  }
  return next;
}

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addToCart = (newItem: CartItem) => {
    setItems((prev) => mergeCartItems(prev, [newItem]));
  };

  const addManyToCart = (newItems: CartItem[]) => {
    if (newItems.length === 0) return;
    setItems((prev) => mergeCartItems(prev, newItems));
  };

  const updateQuantity = (itemKey: string, quantity: number) => {
    setItems((prev) => {
      const target = prev.find((i) => getCartItemKey(i) === itemKey);
      if (!target) return prev;
      if (quantity <= 0) {
        return prev.filter((i) => getCartItemKey(i) !== itemKey);
      }
      const rounded = Math.round(quantity * 100) / 100;
      const isSameAsPriceUnit =
        !target.customSize &&
        target.unitName.toLowerCase() === (target.priceUnit || "Kg").toLowerCase();
      const minBound = isSameAsPriceUnit ? target.minQty : 1;
      const clamped = Math.max(minBound, rounded);
      const finalQty =
        isSameAsPriceUnit && target.stockQty !== null && target.stockQty !== undefined
          ? Math.min(clamped, target.stockQty)
          : clamped;
      return prev.map((i) =>
        getCartItemKey(i) === itemKey ? { ...i, quantity: finalQty } : i
      );
    });
  };

  const removeFromCart = (itemKey: string) => {
    setItems((prev) => prev.filter((i) => getCartItemKey(i) !== itemKey));
  };

  const clearCart = () => setItems([]);

  const totalLines = items.length;

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        addManyToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        totalLines,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
};
