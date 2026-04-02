import { create } from 'zustand';

export const useCartStore = create((set, get) => ({
  items: JSON.parse(localStorage.getItem('kings-cart')) || [],
  isOpen: false,
  toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
  
  addToCart: (product, qty = 1) => {
    set((state) => {
      const existing = state.items.find((i) => i.id === product.id);
      let newItems;
      if (existing) {
        newItems = state.items.map((i) => 
          i.id === product.id ? { ...i, qty: i.qty + qty } : i
        );
      } else {
        newItems = [...state.items, { ...product, qty }];
      }
      localStorage.setItem('kings-cart', JSON.stringify(newItems));
      return { items: newItems, isOpen: true }; // Open cart on add
    });
  },

  removeFromCart: (id) => {
    set((state) => {
      const newItems = state.items.filter((i) => i.id !== id);
      localStorage.setItem('kings-cart', JSON.stringify(newItems));
      return { items: newItems };
    });
  },

  updateQty: (id, qty) => {
    set((state) => {
      const newItems = qty < 1 
        ? state.items.filter(i => i.id !== id) 
        : state.items.map((i) => i.id === id ? { ...i, qty } : i);
      localStorage.setItem('kings-cart', JSON.stringify(newItems));
      return { items: newItems };
    });
  },
  
  clearCart: () => {
    localStorage.removeItem('kings-cart');
    set({ items: [] });
  },

  getTotal: () => {
    return get().items.reduce((total, item) => total + (item.price * item.qty), 0);
  }
}));
