import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { PRODUCTS, CATS, FLAGS } from '../data/products';
import ProductCard from '../components/ProductCard';

export default function Shop() {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialCategory = searchParams.get('cat') || "All";
  const initialOrigin = searchParams.get('origin') || "All";

  const [category, setCategory] = useState(initialCategory);
  const [origin, setOrigin] = useState(initialOrigin);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");

  useEffect(() => {
    if (searchParams.get('cat')) setCategory(searchParams.get('cat'));
    if (searchParams.get('origin')) setOrigin(searchParams.get('origin'));
  }, [location.search]);

  const filteredProducts = useMemo(() => {
    return PRODUCTS.filter(p => {
      if (category !== "All" && p.cat !== category) return false;
      if (origin !== "All" && p.country !== origin) return false;
      if (search && !p.name.toLowerCase().includes(search.toLowerCase()) && 
          !(p.country || "").toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    }).sort((a, b) => {
      if (sort === "price-low") return a.price - b.price;
      if (sort === "price-high") return b.price - a.price;
      if (sort === "rating") return b.rating - a.rating;
      return 0; 
    });
  }, [category, origin, search, sort]);

  const origins = ["All", ...Array.from(new Set(PRODUCTS.map(p => p.country).filter(Boolean)))];

  return (
    <div className="flex-1 w-full relative flex flex-col">
      {/* Header Banner */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden border-b border-gold/10 shrink-0">
        <div className="absolute inset-0 bg-gradient-to-b from-[#111] to-[#050505] pointer-events-none" />
        <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,rgba(212,175,55,0.15)_0%,transparent_50%)] pointer-events-none" />
        <div className="container mx-auto relative z-10 text-center">
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <span className="text-gold tracking-[0.5em] text-[10px] font-mono mb-4 uppercase block">Global Curation</span>
            <h1 className="font-display text-4xl md:text-6xl text-white tracking-[0.2em] text-glow mb-4 uppercase">
              The Collection
            </h1>
            <p className="text-gray-400 font-sans tracking-[0.3em] text-xs max-w-lg mx-auto uppercase">
              Explore our exclusive range of products curated from around the world
            </p>
          </motion.div>
        </div>
      </section>

      {/* Main Shop Interface */}
      <section className="py-12 px-6 md:px-12 bg-[#050505] flex-1 flex flex-col">
        <div className="container mx-auto flex-1 flex flex-col">
          
          {/* Filters */}
          <div className="flex flex-col lg:flex-row gap-6 mb-12 justify-between items-start lg:items-center bg-[#0a0a0a] p-6 rounded-2xl border border-white/5 shadow-lg">
            <div className="flex flex-wrap items-center gap-4 w-full lg:w-auto overflow-hidden">
              <input 
                type="text" 
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="SEARCH ROYALTY..."
                className="bg-[#111] border border-[#333] text-white px-5 py-3 rounded-full text-[10px] font-mono tracking-widest focus:outline-none focus:border-gold/50 transition-colors w-full sm:w-64 uppercase"
              />
              
              <div className="flex gap-2 w-full sm:w-auto overflow-x-auto pb-2 sm:pb-0 hide-scrollbar scroll-smooth">
                {CATS.map(c => (
                  <button
                    key={c}
                    onClick={() => setCategory(c)}
                    className={`px-5 py-3 rounded-full text-[10px] font-bold tracking-[0.2em] transition-all whitespace-nowrap uppercase ${
                      category === c 
                        ? 'bg-gradient-to-r from-gold to-gold-dark text-black shadow-[0_0_15px_rgba(212,175,55,0.4)]' 
                        : 'bg-[#111] text-gray-400 border border-[#333] hover:border-gold/50 hover:text-gold'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4 w-full lg:w-auto">
              <select 
                value={origin} 
                onChange={e => setOrigin(e.target.value)}
                className="bg-[#111] border border-[#333] text-gray-300 px-5 py-3 rounded-full text-[10px] font-bold tracking-[0.2em] focus:outline-none focus:border-gold/50 w-full sm:w-auto uppercase cursor-pointer"
              >
                {origins.map(o => <option key={o} value={o}>Origin: {o}</option>)}
              </select>

              <select 
                value={sort} 
                onChange={e => setSort(e.target.value)}
                className="bg-[#111] border border-[#333] text-gray-300 px-5 py-3 rounded-full text-[10px] font-bold tracking-[0.2em] focus:outline-none focus:border-gold/50 w-full sm:w-auto uppercase cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-low">Price: Low - High</option>
                <option value="price-high">Price: High - Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>

          <div className="flex justify-between items-end border-b border-white/10 pb-4 mb-8">
            <span className="text-gray-500 font-mono text-[10px] tracking-[0.3em] uppercase">
              Showing {filteredProducts.length} Treasures
            </span>
            {(category !== "All" || search || origin !== "All" || sort !== "featured") && (
              <button 
                onClick={() => { setCategory("All"); setOrigin("All"); setSearch(""); setSort("featured"); }}
                className="text-gold border-b border-gold/30 hover:border-gold pb-0.5 text-[10px] font-mono tracking-widest uppercase transition-colors"
              >
                Clear Filters ✕
              </button>
            )}
          </div>

          {/* Grid */}
          <div className="flex-1 relative min-h-[400px]">
            <AnimatePresence mode="popLayout">
              {filteredProducts.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }} 
                  animate={{ opacity: 1, scale: 1 }} 
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="absolute inset-0 flex flex-col items-center justify-center text-center pb-20"
                >
                  <div className="text-7xl mb-6 opacity-20 filter drop-shadow-[0_0_30px_#D4AF37]">🔍</div>
                  <h3 className="font-display text-3xl text-white tracking-[0.2em] mb-4">No Treasures Found</h3>
                  <p className="text-gray-500 font-sans tracking-[0.3em] text-[10px] uppercase max-w-sm leading-relaxed">
                    The royal vaults are empty for this search. Try adjusting your filters.
                  </p>
                </motion.div>
              ) : (
                <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8 pb-20">
                  {filteredProducts.map((p) => (
                    <motion.div
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.4 }}
                      key={p.id}
                    >
                      <ProductCard product={p} />
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>
      </section>
    </div>
  );
}
