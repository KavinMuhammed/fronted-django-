import React from 'react';
import { motion } from 'framer-motion';
import { useCartStore } from '../store/cartStore';
import { Link } from 'react-router-dom';

export default function ProductCard({ product }) {
  const { addToCart } = useCartStore();
  const discount = product.orig && product.orig > product.price 
    ? Math.round((1 - product.price / product.orig) * 100) 
    : 0;

  return (
    <motion.div
      whileHover={{ y: -8 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="group relative flex flex-col bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden hover:border-gold/30 transition-all duration-300 shadow-lg hover:shadow-[0_15px_40px_rgba(212,175,55,0.1)]"
    >
      {/* Badges */}
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
        {product.badge && (
          <span className="bg-gold/10 backdrop-blur-md border border-gold/40 text-gold text-[9px] tracking-[0.2em] font-mono px-3 py-1 rounded-full uppercase shadow-lg">
            {product.badge}
          </span>
        )}
        {discount > 0 && (
          <span className="bg-red-500/10 backdrop-blur-md border border-red-500/30 text-red-500 text-[9px] tracking-[0.2em] font-mono px-3 py-1 rounded-full shadow-lg">
            -{discount}%
          </span>
        )}
      </div>
      
      {/* Product Image / Icon */}
      <Link to={`/product/${product.id}`} className="relative h-[280px] bg-gradient-to-b from-[#111] to-[#050505] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(212,175,55,0.1),transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        <motion.div 
          className="text-8xl filter drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)] group-hover:drop-shadow-[0_0_40px_rgba(212,175,55,0.3)] transition-all duration-500 z-10"
          whileHover={{ scale: 1.15, rotate: [-2, 2, -2, 0] }}
          transition={{ duration: 0.5 }}
        >
          {product.icon}
        </motion.div>
      </Link>

      {/* Content */}
      <div className="p-6 flex flex-col flex-1 bg-gradient-to-t from-[#050505] to-transparent">
        <div className="text-gray-500 text-[10px] tracking-[0.3em] font-mono mb-3 uppercase flex items-center gap-2">
          <span>{product.country || "WORLDWIDE"}</span>
          <span className="w-4 h-px bg-gray-700" />
          <span>{product.cat}</span>
        </div>
        
        <Link to={`/product/${product.id}`}>
          <h3 className="text-white font-display text-xl leading-snug mb-3 group-hover:text-gold transition-colors duration-300 line-clamp-2">
            {product.name}
          </h3>
        </Link>
        
        <div className="flex items-center gap-2 mb-6">
          <div className="flex gap-0.5 text-gold text-xs">
            {Array.from({length: 5}).map((_, i) => (
              <span key={i} className={i < Math.floor(product.rating) ? "" : "opacity-30"}>★</span>
            ))}
          </div>
          <span className="text-gold font-bold text-xs ml-1">{product.rating.toFixed(1)}</span>
          <span className="text-gray-600 text-[10px] tracking-wider ml-1">
            ({product.reviews?.toLocaleString()})
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between pt-5 border-t border-white/5">
          <div className="flex flex-col">
            {discount > 0 && (
              <span className="text-gray-500 text-xs tracking-wider line-through decoration-red-500/50 mb-0.5">
                ${product.orig.toLocaleString(undefined, {minimumFractionDigits: 2})}
              </span>
            )}
            <span className="text-gold font-bold text-lg tracking-wider font-sans">
              ${product.price.toLocaleString(undefined, {minimumFractionDigits: 2})}
            </span>
          </div>
          
          <button 
            onClick={(e) => {
              e.preventDefault();
              addToCart(product);
            }}
            className="bg-[#111] text-white border border-[#333] hover:border-gold hover:text-black rounded-full w-12 h-12 flex items-center justify-center transition-all duration-300 group-hover:bg-gold group-hover:shadow-[0_0_15px_rgba(212,175,55,0.4)]"
          >
            <span className="text-2xl leading-none font-light mb-1">+</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}
