import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Minus, Plus } from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { useNavigate } from 'react-router-dom';

export default function CartDrawer() {
  const { items, isOpen, toggleCart, updateQty, removeFromCart, getTotal } = useCartStore();
  const navigate = useNavigate();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={toggleCart}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[60]"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.5, ease: "circOut" }}
            className="fixed top-0 right-0 h-full w-full max-w-md bg-[#080808] border-l border-gold/10 z-[60] flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <h2 className="text-gold font-display text-2xl tracking-[0.2em]">YOUR CART</h2>
              <button 
                onClick={toggleCart}
                className="text-gray-400 hover:text-white transition-colors p-2"
              >
                <X size={26} />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-6">
                  <div className="text-7xl opacity-20 filter drop-shadow-[0_0_20px_#D4AF37]">🛍️</div>
                  <p className="text-gray-400 font-sans tracking-[0.2em] text-sm leading-relaxed max-w-[200px]">
                    YOUR CART IS EMPTY. DISCOVER ROYALTY.
                  </p>
                  <button 
                    onClick={toggleCart}
                    className="text-gold border border-gold/40 px-10 py-4 rounded-full hover:bg-gold hover:text-black transition-all font-bold tracking-[0.2em] uppercase text-xs"
                  >
                    CONTINUE SHOPPING
                  </button>
                </div>
              ) : (
                items.map((item) => (
                  <motion.div 
                    layout
                    key={item.id} 
                    className="flex gap-5 p-4 bg-[#111] rounded-2xl border border-white/5 relative group hover:border-gold/30 transition-colors"
                  >
                    <div className="w-24 h-28 bg-gradient-to-br from-[#1a1a1a] to-[#0a0a0a] rounded-xl flex items-center justify-center text-5xl shadow-inner border border-white/5">
                      {item.icon}
                    </div>
                    
                    <div className="flex-1 flex flex-col justify-center py-1">
                      <h3 className="font-display text-white text-lg leading-tight mb-2 pr-4">{item.name}</h3>
                      <p className="text-gold font-bold mb-4 tracking-wider">${item.price.toLocaleString(undefined, {minimumFractionDigits: 2})}</p>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 bg-[#1a1a1a] rounded-full px-4 py-1.5 border border-[#333]">
                          <button onClick={() => updateQty(item.id, item.qty - 1)} className="text-gold hover:text-white transition-colors"><Minus size={14} /></button>
                          <span className="text-sm font-bold w-4 text-center font-mono">{item.qty}</span>
                          <button onClick={() => updateQty(item.id, item.qty + 1)} className="text-gold hover:text-white transition-colors"><Plus size={14} /></button>
                        </div>
                        <button 
                          onClick={() => removeFromCart(item.id)}
                          className="text-red-500/60 hover:text-red-500 transition-colors text-xs font-bold tracking-widest bg-red-500/10 px-3 py-1.5 rounded-full"
                        >
                          REMOVE
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="p-8 bg-[#0a0a0a] flex flex-col gap-6 border-t border-gold/20 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] z-10">
                <div className="space-y-4 font-sans text-sm">
                  <div className="flex justify-between text-gray-400">
                    <span className="tracking-[0.2em] uppercase">Subtotal</span>
                    <span className="text-white">${getTotal().toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                  <div className="flex justify-between text-gray-400">
                    <span className="tracking-[0.2em] uppercase">Worldwide Shipping</span>
                    <span className="text-green-500 font-bold tracking-widest">FREE ✦</span>
                  </div>
                  <div className="h-px w-full bg-white/10 my-6" />
                  <div className="flex justify-between items-end">
                    <span className="font-display text-gold text-2xl tracking-[0.2em]">TOTAL</span>
                    <span className="font-display text-white text-4xl font-bold">${getTotal().toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                </div>

                <button 
                  onClick={() => {
                    toggleCart();
                    navigate('/checkout');
                  }}
                  className="w-full mt-4 bg-gradient-to-r from-gold to-gold-dark text-royal-dark font-bold uppercase tracking-[0.3em] py-5 rounded-full hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_0_30px_rgba(212,175,55,0.3)] hover:shadow-[0_0_50px_rgba(212,175,55,0.6)]"
                >
                  SECURE CHECKOUT
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
