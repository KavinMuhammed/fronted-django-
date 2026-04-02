import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import CinematicIntro from '../animations/3DIntro';
import productService from '../services/productService';

export default function Home() {
  const [introFinished, setIntroFinished] = useState(false);
  const [featured, setFeatured] = useState([]);
  const [countries, setCountries] = useState({});
  const [loading, setLoading] = useState(true);
  const [dragConstraint, setDragConstraint] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [featuredData, allProductsData] = await Promise.all([
          productService.getFeaturedProducts(),
          productService.getProducts({ limit: 100 })
        ]);

        if (featuredData.success) {
          setFeatured(featuredData.products);
        }

        if (allProductsData.success) {
          const byCountry = {};
          (allProductsData.results || allProductsData.products || []).forEach(p => {
            const countryName = p.country || "Global";
            if (!byCountry[countryName]) byCountry[countryName] = [];
            byCountry[countryName].push(p);
          });
          setCountries(byCountry);
        }
      } catch (err) {
        console.error("Failed to load home data", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    // 320px width + 24px gap per item = 344px total width approximation per card
    const sliderWidth = (featured?.length || 0) * 344;
    const windowWidth = typeof window !== 'undefined' ? window.innerWidth : 1000;
    setDragConstraint(-(sliderWidth - windowWidth + 100)); // 100 for padding allowance
  }, [featured?.length]);

  return (
    <>
      <AnimatePresence>
        {!introFinished && <CinematicIntro onComplete={() => setIntroFinished(true)} />}
      </AnimatePresence>

      <AnimatePresence>
        {introFinished && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className="flex flex-col w-full"
          >
            {/* Hero Section */}
            <section className="relative min-h-[90vh] flex flex-col items-center justify-center text-center px-6 overflow-hidden">
              {/* Background ambient glow */}
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.15)_0%,transparent_60%)] pointer-events-none" />
              {/* Spinning borders for luxurious depth */}
              <div className="absolute top-[20%] left-[10%] w-[300px] h-[300px] border border-gold/10 rounded-full pointer-events-none animate-spin-slow" />
              <div className="absolute bottom-[20%] right-[10%] w-[400px] h-[400px] border border-gold/5 rounded-full pointer-events-none animate-spin-slow" style={{ animationDirection: 'reverse' }} />
              
              <motion.div 
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 1.5, delay: 0.2, ease: "easeOut" }}
                className="z-10 relative flex flex-col items-center"
              >
                <div className="text-gray-400 text-[10px] md:text-sm tracking-[0.5em] font-mono mb-8 uppercase">✦ Welcome To Royalty ✦</div>
                <h1 className="font-display text-5xl md:text-8xl lg:text-9xl font-black leading-[1.1] mb-8">
                  <span className="text-white">Kings</span><br/>
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-gold-light via-gold to-gold-dark text-glow">
                    International
                  </span>
                </h1>
                
                <p className="text-gray-400 text-xs md:text-sm lg:text-base max-w-2xl mx-auto leading-loose mb-14 tracking-[0.2em] md:tracking-[0.3em] font-sans">
                  THE WORLD'S FINEST PRODUCTS, METICULOUSLY CURATED FROM <span className="text-gold font-bold">{Object.keys(countries).length || 0}+ COUNTRIES</span> FOR THE DISCERNING GLOBAL CITIZEN.
                </p>
                
                <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
                  <Link 
                    to="/shop" 
                    className="bg-gradient-to-r from-gold to-gold-dark text-royal-dark px-10 py-4 rounded-full font-bold tracking-[0.3em] uppercase text-[11px] hover:scale-105 active:scale-95 transition-all shadow-[0_0_20px_rgba(212,175,55,0.4)] hover:shadow-[0_0_40px_rgba(212,175,55,0.7)]"
                  >
                    Explore Collection ✦
                  </Link>
                  <Link 
                    to="/shop?cat=Luxury" 
                    className="bg-transparent border border-gold text-gold px-10 py-4 rounded-full font-bold tracking-[0.3em] uppercase text-[11px] hover:bg-gold/10 hover:shadow-[0_0_20px_rgba(212,175,55,0.2)] transition-all"
                  >
                    View Luxury
                  </Link>
                </div>
              </motion.div>
            </section>

            {/* Featured Carousel */}
            <section className="py-24 px-0 bg-[#0a0a0a] border-y border-white/5 relative z-20">
              <div className="container mx-auto px-6 md:px-12">
                <div className="flex flex-col items-center text-center mb-16">
                  <span className="text-gold tracking-[0.4em] text-[10px] font-mono mb-4 uppercase">Hand-Picked</span>
                  <h2 className="font-display text-3xl md:text-5xl text-white tracking-widest">FEATURED WORLDWIDE</h2>
                </div>
              </div>
                
              {/* Horizontal draggable carousel using framer-motion */}
              <div className="w-full overflow-hidden relative">
                {/* Gradient Masks */}
                <div className="absolute top-0 left-0 bottom-0 w-8 md:w-24 bg-gradient-to-r from-[#0a0a0a] to-transparent z-10 pointer-events-none" />
                <div className="absolute top-0 right-0 bottom-0 w-8 md:w-24 bg-gradient-to-l from-[#0a0a0a] to-transparent z-10 pointer-events-none" />
                
                <motion.div 
                  drag="x"
                  dragConstraints={{ right: 0, left: dragConstraint }}
                  whileTap={{ cursor: "grabbing" }}
                  className="flex gap-6 cursor-grab pl-6 pr-32 md:pl-12 py-8"
                  style={{ width: "max-content" }}
                >
                  {featured.map((product, i) => (
                    <motion.div 
                      key={product.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.1, duration: 0.6 }}
                      className="w-[280px] md:w-[320px] shrink-0 pointer-events-auto"
                    >
                      <ProductCard product={product} />
                    </motion.div>
                  ))}
                </motion.div>
              </div>
              
              <div className="flex justify-center mt-12">
                <Link to="/shop" className="text-gold tracking-[0.3em] font-sans border-b border-gold/30 hover:border-gold pb-1 transition-colors uppercase text-xs">
                  View All Products →
                </Link>
              </div>
            </section>

            {/* Shop by Origin */}
            <section className="py-24 px-6 md:px-12 bg-[#050505] relative overflow-hidden z-10">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-px bg-gradient-to-r from-transparent via-gold/30 to-transparent" />
              <div className="container mx-auto">
                <div className="flex flex-col items-center text-center mb-16">
                  <span className="text-gray-500 tracking-[0.4em] text-[10px] font-mono mb-4 uppercase">Global Discoveries</span>
                  <h2 className="font-display text-3xl md:text-5xl text-white tracking-widest text-glow">SHOP BY ORIGIN</h2>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                  {Object.entries(countries).sort((a,b) => b[1].length - a[1].length).slice(0,8).map(([country, prods], i) => (
                    <motion.div
                      initial={{ opacity: 0, y: 30 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.1, duration: 0.6 }}
                      key={country}
                    >
                      <Link 
                        to={`/shop?origin=${country}`}
                        className="group flex flex-col items-center justify-center p-8 md:p-12 bg-[#111]/80 backdrop-blur-md border border-white/5 rounded-2xl hover:border-gold/30 hover:bg-[#151515] transition-all duration-500 shadow-lg hover:shadow-[0_10px_30px_rgba(212,175,55,0.15)]"
                      >
                        <span className="text-5xl md:text-6xl mb-6 group-hover:scale-110 group-hover:rotate-[10deg] transition-transform duration-500 filter drop-shadow-lg">
                          🌍
                        </span>
                        <h3 className="font-display text-lg md:text-xl text-white tracking-widest group-hover:text-gold transition-colors">{country}</h3>
                        <p className="text-gray-500 font-mono text-[9px] md:text-[10px] tracking-[0.3em] mt-3 uppercase">
                          {prods.length} EXCLUSIVE{prods.length > 1 ? "S" : ""}
                        </p>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </div>
            </section>

          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
