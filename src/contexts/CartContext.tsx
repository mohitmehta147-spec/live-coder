import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type CartItem = {
  id: string;
  name: string;
  name_hi: string | null;
  price: number;
  mrp: number;
  image_url: string | null;
  slug: string;
  quantity: number;
  stock?: number | null;
};

type CartContextType = {
  items: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, qty: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
};

const CartContext = createContext<CartContextType>({
  items: [],
  addToCart: () => {},
  removeFromCart: () => {},
  updateQuantity: () => {},
  clearCart: () => {},
  totalItems: 0,
  totalPrice: 0,
  isOpen: false,
  setIsOpen: () => {},
});

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cart");
      if (saved) setItems(JSON.parse(saved));
    } catch {
      setItems([]);
    }
    setCartLoaded(true);
  }, []);

  useEffect(() => {
    if (!cartLoaded) return;
    localStorage.setItem("cart", JSON.stringify(items));
  }, [cartLoaded, items]);

  const addToCart = (item: Omit<CartItem, "quantity">, qty = 1) => {
    const stock = item.stock == null ? null : Number(item.stock);
    if (stock !== null && Number.isFinite(stock) && stock <= 0) return;
    setItems((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      const requestedQuantity = existing ? existing.quantity + qty : qty;
      const quantity = stock !== null && Number.isFinite(stock)
        ? Math.min(requestedQuantity, stock)
        : requestedQuantity;
      if (existing) {
        return prev.map((i) => i.id === item.id ? { ...i, ...item, quantity } : i);
      }
      return [...prev, { ...item, quantity }];
    });
    setIsOpen(true);
  };

  const removeFromCart = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));

  const updateQuantity = (id: string, qty: number) => {
    if (qty <= 0) return removeFromCart(id);
    setItems((prev) => prev.map((i) => {
      if (i.id !== id) return i;
      const stock = i.stock == null ? null : Number(i.stock);
      if (stock !== null && Number.isFinite(stock)) {
        if (stock <= 0) return i;
        return { ...i, quantity: Math.min(qty, stock) };
      }
      return { ...i, quantity: qty };
    }));
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + i['price'] * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addToCart, removeFromCart, updateQuantity, clearCart, totalItems, totalPrice, isOpen, setIsOpen }}>
      {children}
    </CartContext.Provider>
  );
};