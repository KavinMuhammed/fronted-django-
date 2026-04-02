import React from 'react';

export default function Footer() {
  return (
    <footer className="bg-gradient-to-br from-[#050505] to-[#0a0a0a] border-t border-[#1a1a1a] py-16 px-6 mt-20 relative overflow-hidden">
      {/* Subtle Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-20 bg-gold/5 blur-[100px] pointer-events-none" />
      
      <div className="container mx-auto text-center space-y-8 relative z-10">
        <div className="flex justify-center items-center gap-3">
          <span className="text-3xl">👑</span>
          <div className="flex flex-col items-center">
            <h2 className="text-gold font-display text-2xl font-bold tracking-[0.3em]">KINGS</h2>
            <p className="text-white/60 tracking-[0.5em] text-[10px] mt-1 font-sans">INTERNATIONAL</p>
          </div>
        </div>
        
        <p className="text-gray-400 font-sans tracking-[0.2em] text-xs max-w-lg mx-auto leading-loose">
          THE WORLD'S FINEST GARMENTS AND LUXURY PRODUCTS, CURATED FOR THE DISCERNING GLOBAL CITIZEN.
        </p>
        
        <div className="pt-10 border-t border-[#1a1a1a] flex flex-col md:flex-row items-center justify-between gap-6 text-xs tracking-[0.2em] text-gray-500 font-mono">
          <span>&copy; {new Date().getFullYear()} KINGS GARMENTS</span>
          
          <div className="flex gap-8">
            <a href="#" className="hover:text-gold transition-all duration-300">PRIVACY</a>
            <a href="#" className="hover:text-gold transition-all duration-300">TERMS</a>
            <a href="#" className="hover:text-gold transition-all duration-300">SHIPPING</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
