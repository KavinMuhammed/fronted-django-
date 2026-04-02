import React, { useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useCartStore } from '../store/cartStore';
import { motion } from 'framer-motion';
import { ArrowLeft, ShieldCheck, Truck, RefreshCcw, Lock } from 'lucide-react';
import productService from '../services/productService';

const FLAGS = {
  Japan: "🇯🇵", Korea: "🇰🇷", USA: "🇺🇸", UK: "🇬🇧", Italy: "🇮🇹",
  France: "🇫🇷", Germany: "🇩🇪", India: "🇮🇳", China: "🇨🇳", Spain: "🇪🇸",
  Dubai: "🇦🇪", Switzerland: "🇨🇭", Sweden: "🇸🇪", Morocco: "🇲🇦",
  Turkey: "🇹🇷", Ethiopia: "🇪🇹", Colombia: "🇨🇴", Belgium: "🇧🇪",
  Brazil: "🇧🇷", Australia: "🇦🇺", Netherlands: "🇳🇱", Greece: "🇬🇷",
  Mexico: "🇲🇽", Peru: "🇵🇪", Thailand: "🇹🇭", Vietnam: "🇻🇳",
  Portugal: "🇵🇹", Argentina: "🇦🇷", Egypt: "🇪🇬", Nigeria: "🇳🇬",
  "United Kingdom": "🇬🇧", "Global": "🌍"
};

export default function ProductDetail() {
  const { id } = useParams(); // This is the slug
  const navigate = useNavigate();
  const { addToCart } = useCartStore();
  
  const [product, setProduct] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      try {
        const data = await productService.getProductBySlug(id);
        if (data.success) {
          setProduct(data.product);
        } else {
          setError("Not Found");
        }
      } catch (err) {
        console.error("Failed to fetch product", err);
        setError("Failed to load treasure.");
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
    window.scrollTo(0, 0);
  }, [id]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[70vh] bg-[#050505]">
        <div className="w-12 h-12 border-4 border-gold/20 border-t-gold rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[70vh] bg-[#050505] text-white">
        <h2 className="font-display text-4xl mb-6">{error || "Treasure Not Found"}</h2>
        <button onClick={() => navigate('/shop')} className="text-gold border border-gold/50 px-8 py-3 rounded-full tracking-[0.2em] uppercase text-xs hover:bg-gold hover:text-black transition-colors">
          Return to Collection
        </button>
      </div>
    );
  }

  const originalPrice = product.compare_price || product.orig;
  const currentPrice = product.price;

  const discount = originalPrice && originalPrice > currentPrice 
    ? Math.round((1 - currentPrice / originalPrice) * 100) 
    : 0;

  const rating = product.average_rating || product.rating || 0;
  const reviews = product.review_count || product.reviews || 0;
  const category = product.category_name || product.cat;
  const imageSrc = product.primary_image || product.image;

  const features = [
    { icon: <Truck size={20} />, title: "Free Worldwide Shipping" },
    { icon: <RefreshCcw size={20} />, title: "30-Day Global Returns" },
    { icon: <ShieldCheck size={20} />, title: "Authenticity Guarantee" },
    { icon: <Lock size={20} />, title: "Secure Payment" }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex-1 w-full bg-[#0a0a0a]"
    >
      <div className="container mx-auto px-6 md:px-12 py-12 lg:py-20 lg:min-h-[85vh] flex items-center">
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-20 w-full">
          
          {/* Left: Interactive Gallery/Icon */}
          <div className="w-full lg:w-[45%] flex flex-col gap-6">
            <button onClick={() => navigate(-1)} className="flex items-center gap-3 text-gray-500 hover:text-gold transition-colors font-mono text-[10px] tracking-[0.3em] uppercase w-fit mb-2">
              <ArrowLeft size={16} /> Back
            </button>
            
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.8, type: "spring" }}
              className="relative w-full aspect-[4/5] sm:aspect-square lg:aspect-[4/5] bg-gradient-to-br from-[#1a1a1a] to-[#050505] rounded-3xl border border-white/5 flex items-center justify-center overflow-hidden shadow-2xl group"
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(212,175,55,0.1),transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
              
              {product.badge && (
                <div className="absolute top-6 left-6 bg-gold/10 backdrop-blur-md border border-gold/40 text-gold text-[10px] tracking-[0.2em] font-mono px-4 py-1.5 rounded-full uppercase z-10 shadow-[0_0_20px_rgba(212,175,55,0.2)]">
                  {product.badge}
                </div>
              )}
              
              <motion.div 
                className="w-full h-full flex items-center justify-center filter drop-shadow-[0_20px_40px_rgba(0,0,0,0.8)] group-hover:drop-shadow-[0_0_60px_rgba(212,175,55,0.4)] transition-all duration-500 z-10 p-8"
                whileHover={{ scale: 1.05 }}
                transition={{ duration: 0.8 }}
              >
                {imageSrc ? (
                  <img 
                    src={imageSrc} 
                    alt={product.name} 
                    className="max-w-full max-h-full object-contain"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'block';
                    }}
                  />
                ) : null}
                <span 
                  className="text-[120px] sm:text-[150px] md:text-[200px]"
                  style={{ display: imageSrc ? 'none' : 'block' }}
                >
                  {product.icon || "📦"}
                </span>
              </motion.div>
            </motion.div>
          </div>

          {/* Right: Product Details */}
          <div className="w-full lg:w-[55%] flex flex-col justify-center py-6">
            <motion.div
              initial={{ x: 30, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              <div className="flex flex-wrap items-center gap-4 mb-6">
                <span className="text-gray-400 font-mono text-[10px] tracking-[0.3em] uppercase bg-[#1a1a1a] px-4 py-1.5 rounded-full border border-white/5">
                  <span className="mr-2 text-sm">{FLAGS[product.country]}</span> {product.country || "GLOBAL"}
                </span>
                <span className="text-gold font-mono text-[10px] tracking-[0.3em] uppercase border border-gold/30 px-4 py-1.5 rounded-full">
                  {category}
                </span>
              </div>

              <h1 className="font-display text-4xl md:text-5xl lg:text-7xl font-bold text-white mb-6 leading-tight">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-center gap-6 mb-8">
                <div className="flex items-center gap-2 bg-[#111] px-5 py-2.5 rounded-full border border-white/5">
                  <span className="text-gold tracking-widest text-sm flex gap-1">
                    {Array.from({length: 5}).map((_, i) => (
                      <span key={i} className={i < Math.floor(rating) ? "" : "opacity-30"}>★</span>
                    ))}
                  </span>
                  <span className="text-white font-bold text-sm ml-2">{rating.toFixed(1)}</span>
                  <span className="text-gray-500 text-xs ml-1 font-mono">({reviews?.toLocaleString()} REVIEWS)</span>
                </div>
              </div>

              <p className="text-gray-400 font-sans text-sm md:text-base leading-loose tracking-widest uppercase mb-10 max-w-2xl bg-white/5 p-6 rounded-2xl border-l-[3px] border-gold">
                {product.description || product.desc}
              </p>

              <div className="flex items-end gap-6 mb-12 pb-10 border-b border-white/10">
                <div className="flex flex-col">
                  {discount > 0 && (
                    <span className="text-gray-500 text-sm tracking-[0.2em] line-through decoration-red-500/50 mb-1">
                      ${originalPrice.toLocaleString(undefined, {minimumFractionDigits: 2})}
                    </span>
                  )}
                  <span className="text-gold font-bold text-4xl lg:text-6xl tracking-wider font-sans">
                    ${currentPrice.toLocaleString(undefined, {minimumFractionDigits: 2})}
                  </span>
                </div>
                {discount > 0 && (
                  <span className="bg-red-500/10 border border-red-500/30 text-red-500 text-[10px] tracking-[0.2em] font-mono px-4 py-2 rounded-full mb-2">
                    SAVE {discount}%
                  </span>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-6 mb-12">
                <button 
                  onClick={() => addToCart(product)}
                  className="flex-1 bg-gradient-to-r from-gold to-gold-dark text-black font-bold uppercase tracking-[0.3em] py-5 sm:py-6 rounded-full hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_0_30px_rgba(212,175,55,0.3)] hover:shadow-[0_0_50px_rgba(212,175,55,0.6)] text-xs"
                >
                  ADD TO ROYAL CART ✦
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {features.map((f, i) => (
                  <div key={i} className="flex items-center gap-4 text-gray-400 p-5 bg-[#111]/50 rounded-2xl border border-white/5 hover:border-gold/30 transition-colors">
                    <span className="text-gold p-2 bg-gold/10 rounded-full">{f.icon}</span>
                    <span className="text-[10px] font-mono tracking-widest uppercase leading-snug">{f.title}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
