import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Search, Menu, X } from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { Link, useLocation } from 'react-router-dom';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const { items, toggleCart } = useCartStore();
  const cartCount = items.reduce((acc, item) => acc + item.qty, 0);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const links = [
    { name: 'Home', path: '/' },
    { name: 'Shop All', path: '/shop' },
    { name: 'Collections', path: '/shop?cat=Luxury' },
  ];

  return (
    <>
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          scrolled ? 'bg-royal-dark/95 backdrop-blur-md border-b border-gold/20 py-4 shadow-[0_4px_30px_rgba(0,0,0,0.5)]' : 'bg-transparent py-6'
        }`}
      >
        <div className="container mx-auto px-6 md:px-12 flex items-center justify-between">
          
          {/* Logo */}
          <Link to="/" className="flex flex-col items-center group cursor-pointer">
            <div className="flex items-center gap-3">
              <span className="text-3xl group-hover:scale-110 transition-transform duration-300">👑</span>
              <div className="flex flex-col">
                <h1 className="text-white group-hover:text-gold font-display text-xl md:text-2xl font-bold tracking-[0.2em] leading-none transition-colors duration-300">
                  KINGS
                </h1>
                <p className="text-gold/80 text-[10px] tracking-[0.4em] font-sans mt-0.5 ml-1">GARMENTS</p>
              </div>
            </div>
          </Link>

          {/* Desktop Links */}
          <div className="hidden md:flex items-center gap-10">
            {links.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className={`text-sm tracking-widest uppercase font-sans font-semibold transition-all duration-300 ${
                  location.pathname === link.path || (link.path !== '/' && location.pathname.startsWith(link.path) && !link.path.includes('?'))
                    ? 'text-gold'
                    : 'text-gray-400 hover:text-gold'
                }`}
              >
                {link.name}
              </Link>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-6">
            <button className="text-gray-300 hover:text-gold transition-colors hidden md:block">
              <Search size={22} />
            </button>
            
            <button 
              onClick={toggleCart}
              className="relative flex items-center gap-2 px-5 py-2.5 rounded-full border border-gold/40 hover:border-gold hover:bg-gold/10 transition-all text-gold cursor-pointer group"
            >
              <ShoppingBag size={18} className="group-hover:scale-110 transition-transform" />
              <span className="hidden md:inline text-xs font-bold tracking-widest font-sans uppercase">CART</span>
              
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute -top-2 -right-2 bg-gradient-to-tr from-gold to-gold-light text-royal-dark text-[11px] w-6 h-6 flex items-center justify-center rounded-full font-bold shadow-lg"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
            
            {/* Mobile Toggle */}
            <button className="md:hidden text-gray-300 hover:text-gold transition-colors" onClick={() => setMobileMenu(true)}>
              <Menu size={28} />
            </button>
          </div>
        </div>
      </motion.nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenu && (
          <motion.div 
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: "tween", duration: 0.4 }}
            className="fixed inset-0 bg-royal-dark/95 backdrop-blur-xl z-50 flex flex-col p-8 md:hidden"
          >
            <div className="flex justify-between items-center mb-16">
              <div className="text-2xl">👑</div>
              <button onClick={() => setMobileMenu(false)} className="text-gold p-2">
                <X size={32} />
              </button>
            </div>
            
            <div className="flex flex-col items-center justify-center gap-10 flex-1">
              {links.map((link) => (
                <Link 
                  key={link.name} 
                  to={link.path} 
                  onClick={() => setMobileMenu(false)} 
                  className="text-3xl tracking-[0.2em] uppercase font-display font-semibold text-gray-300 hover:text-gold transition-colors"
                >
                  {link.name}
                </Link>
              ))}
              
              <div className="w-16 h-px bg-gold/30 my-4" />
              
              <button 
                onClick={() => {
                  setMobileMenu(false);
                  toggleCart();
                }}
                className="text-xl tracking-widest font-sans text-gold hover:text-white transition-colors uppercase flex items-center gap-3"
              >
                <ShoppingBag /> View Cart ({cartCount})
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
