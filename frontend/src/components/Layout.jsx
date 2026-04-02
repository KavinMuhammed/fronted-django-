import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import CartDrawer from './CartDrawer';
import SnakeCursor from '../animations/SnakeCursor';

export default function Layout({ children }) {
  // Fallback check to avoid cursor on touch devices where possible
  const isTouchDevice = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);

  return (
    <div className="relative flex flex-col min-h-screen bg-[#050505] selection:bg-gold/40 selection:text-white">
      {!isTouchDevice && <SnakeCursor />}
      <Navbar />
      <CartDrawer />
      <main className="flex-1 flex flex-col w-full h-full relative z-10">
        {children}
      </main>
      <Footer />
    </div>
  );
}
