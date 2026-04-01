import { useState, useEffect, useRef, useCallback } from "react";

const G = "#C9A84C";
const GL = "#F0C040";
const GD = "#8B6914";
const BG = "#070707";
const C1 = "#111111";
const C2 = "#1A1A1A";
const C3 = "#242424";
const WT = "#FFFFFF";
const GR = "#888888";
const GR2 = "#555555";

const FLAGS = {
  Japan: "🇯🇵", Korea: "🇰🇷", USA: "🇺🇸", UK: "🇬🇧", Italy: "🇮🇹",
  France: "🇫🇷", Germany: "🇩🇪", India: "🇮🇳", China: "🇨🇳", Spain: "🇪🇸",
  Dubai: "🇦🇪", Switzerland: "🇨🇭", Sweden: "🇸🇪", Morocco: "🇲🇦",
  Turkey: "🇹🇷", Ethiopia: "🇪🇹", Colombia: "🇨🇴", Belgium: "🇧🇪",
  Brazil: "🇧🇷", Australia: "🇦🇺", Netherlands: "🇳🇱", Greece: "🇬🇷",
  Mexico: "🇲🇽", Peru: "🇵🇪", Thailand: "🇹🇭", Vietnam: "🇻🇳",
  Portugal: "🇵🇹", Argentina: "🇦🇷", Egypt: "🇪🇬", Nigeria: "🇳🇬",
};

const PRODUCTS = [
  { id:1, name:"Sony WH-1000XM5 Headphones", price:349.99, orig:399.99, cat:"Electronics", country:"Japan", rating:4.9, reviews:2847, icon:"🎧", badge:"Bestseller", desc:"Industry-leading noise cancellation with Dual Noise Sensor Technology. 30-hour battery life. Premium sound quality engineered in Tokyo." },
  { id:2, name:"Samsung Galaxy Z Fold 5", price:1799.99, orig:1999.99, cat:"Electronics", country:"Korea", rating:4.8, reviews:1203, icon:"📱", badge:"New", desc:"The most advanced foldable smartphone. 7.6\" Dynamic AMOLED 2X display. Flex Mode for hands-free shooting and multitasking." },
  { id:3, name:"Dyson Airwrap Complete", price:549.00, orig:599.00, cat:"Beauty", country:"UK", rating:4.7, reviews:3412, icon:"💨", badge:"Premium", desc:"Styles, waves, curls, and dries without extreme heat. Coanda effect technology. Award-winning British engineering." },
  { id:4, name:"Apple AirPods Pro 2nd Gen", price:249.99, orig:279.99, cat:"Electronics", country:"USA", rating:4.9, reviews:5621, icon:"🎵", badge:"Bestseller", desc:"Adaptive Audio adjusts dynamically. Personalized Spatial Audio. USB-C charging. Up to 30 hours total listening time." },
  { id:5, name:"Hermès Silk Scarf", price:425.00, orig:425.00, cat:"Fashion", country:"France", rating:5.0, reviews:892, icon:"🧣", badge:"Luxury", desc:"Hand-rolled edges. Pure silk twill. Each scarf takes 750 hours to create. Iconic Parisian craftsmanship since 1837." },
  { id:6, name:"Rolex Datejust 36 (Inspired)", price:4299.99, orig:4999.99, cat:"Jewelry", country:"Switzerland", rating:4.9, reviews:421, icon:"⌚", badge:"Premium", desc:"Timeless elegance. Fluted bezel. Jubilee bracelet. Water-resistant to 100m. The pinnacle of horological craftsmanship." },
  { id:7, name:"Gucci GG Marmont Bag", price:1350.00, orig:1350.00, cat:"Fashion", country:"Italy", rating:4.8, reviews:1567, icon:"👜", badge:"Luxury", desc:"Matelassé chevron leather. Double G hardware. Magnetic snap closure. Made in Florence, Italy by master craftsmen." },
  { id:8, name:"Illy X7.1 Espresso Machine", price:299.00, orig:349.00, cat:"Food & Gourmet", country:"Italy", rating:4.7, reviews:876, icon:"☕", badge:"Chef's Pick", desc:"Professional-grade espresso at home. Precise pressure control. Compatible with illy iperEspresso capsules. Italian design icon." },
  { id:9, name:"Ethiopian Yirgacheffe Coffee", price:42.00, orig:42.00, cat:"Food & Gourmet", country:"Ethiopia", rating:4.9, reviews:2341, icon:"🫘", badge:"Rare", desc:"Single-origin specialty coffee. Berry and citrus notes. Natural sun-dried process. Altitude 1750-2200m. Award-winning." },
  { id:10, name:"Loewe Puzzle Bag", price:2150.00, orig:2150.00, cat:"Fashion", country:"Spain", rating:4.8, reviews:643, icon:"🧩", badge:"Designer", desc:"Geometric construction. Calfskin leather. Designed by Jonathan Anderson. Architectural form meets Spanish leather mastery." },
  { id:11, name:"Maison Margiela Replica Perfume", price:189.00, orig:189.00, cat:"Beauty", country:"France", rating:4.8, reviews:1892, icon:"🌹", badge:"Bestseller", desc:"Beach Walk — Bergamot, Ylang Ylang, Cedar. Inspired by a morning stroll on a Caribbean beach. 100ml Eau de Toilette." },
  { id:12, name:"De Beers Diamond Pendant", price:3500.00, orig:3500.00, cat:"Jewelry", country:"UK", rating:5.0, reviews:312, icon:"💎", badge:"Luxury", desc:"0.5ct brilliant-cut diamond. 18ct white gold setting. GIA certified. Comes with luxury presentation box. Eternal beauty." },
  { id:13, name:"Royal Kashmiri Pashmina Shawl", price:285.00, orig:320.00, cat:"Fashion", country:"India", rating:4.9, reviews:1204, icon:"🧤", badge:"Handcrafted", desc:"100% pure pashmina from Himalayan mountain goats. Hand-woven by master artisans in Srinagar. Incredibly soft and warm." },
  { id:14, name:"Nikon Z9 Mirrorless Camera", price:5499.00, orig:5999.00, cat:"Electronics", country:"Japan", rating:4.9, reviews:784, icon:"📷", badge:"Professional", desc:"45.7 Megapixel BSI CMOS sensor. 8K UHD video. Vertical-layout body. The pinnacle of Nikon engineering." },
  { id:15, name:"Valrhona Dark Chocolate Box", price:65.00, orig:65.00, cat:"Food & Gourmet", country:"France", rating:4.9, reviews:3241, icon:"🍫", badge:"Gourmet", desc:"72% Grand Cru dark chocolate. Single-origin Domaine de Valrhona. Tasting notes: red fruit, roasted nuts. 500g assortment." },
  { id:16, name:"Turkish Hereke Silk Rug 4x6", price:2800.00, orig:3200.00, cat:"Home", country:"Turkey", rating:5.0, reviews:198, icon:"🏠", badge:"Handmade", desc:"Hand-knotted in Hereke, Turkey. 700 knots per sq inch. 100% natural silk. Museum-quality craftsmanship. 4ft × 6ft." },
  { id:17, name:"Veuve Clicquot Champagne (6 btl)", price:420.00, orig:480.00, cat:"Food & Gourmet", country:"France", rating:4.9, reviews:2156, icon:"🥂", badge:"Celebration", desc:"Yellow Label Brut. Iconic orange label since 1772. Fine bubbles, fresh brioche aroma, apple and citrus notes." },
  { id:18, name:"Leica Q3 Compact Camera", price:5995.00, orig:5995.00, cat:"Electronics", country:"Germany", rating:4.9, reviews:456, icon:"🎞️", badge:"Iconic", desc:"60 Megapixel full-frame sensor. Summilux 28mm f/1.7 ASPH lens. Timeless Leica design. Made in Wetzlar, Germany." },
  { id:19, name:"Moroccan Argan Oil (Premium)", price:89.00, orig:110.00, cat:"Beauty", country:"Morocco", rating:4.8, reviews:2789, icon:"✨", badge:"Organic", desc:"100% pure cold-pressed argan oil. Hand-harvested by Berber women cooperative. ECOCERT certified. 100ml. Liquid gold." },
  { id:20, name:"Colombian Emerald Ring", price:1850.00, orig:2100.00, cat:"Jewelry", country:"Colombia", rating:4.9, reviews:387, icon:"💚", badge:"Rare", desc:"1.2ct natural Colombian emerald. 18k yellow gold setting. Certificate of authenticity. Vivid green, eye-clean quality." },
  { id:21, name:"Darjeeling First Flush Tea", price:75.00, orig:75.00, cat:"Food & Gourmet", country:"India", rating:4.9, reviews:1893, icon:"🍵", badge:"Rare", desc:"First Flush 2024 harvest. Muscatel character. Altitude 7000ft. Hand-plucked from Makaibari Estate. 100g loose leaf." },
  { id:22, name:"LEGO Architecture Eiffel Tower", price:629.99, orig:629.99, cat:"Home", country:"Denmark", badge:"", country:"Netherlands", rating:4.8, reviews:3421, icon:"🗼", badge:"Collector", desc:"10307 pieces. 1.5m tall when built. Detailed recreation of the iconic Paris landmark. For adult collectors." },
  { id:23, name:"Bulgari Serpenti Bracelet", price:4200.00, orig:4200.00, cat:"Jewelry", country:"Italy", rating:5.0, reviews:234, icon:"🐍", badge:"Iconic", desc:"Goldplated sterling silver with malachite scales. Serpenti head with CZ eyes. Iconic Roman design since 1948." },
  { id:24, name:"Nike Air Jordan 1 Retro High", price:180.00, orig:180.00, cat:"Fashion", country:"USA", rating:4.8, reviews:8734, icon:"👟", badge:"Limited", desc:"OG colorway. Premium leather upper. Air-sole unit. Iconic 1985 design. Unisex sizing. Ships in original box." },
  { id:25, name:"Adidas Ultraboost 24", price:190.00, orig:220.00, cat:"Fashion", country:"Germany", rating:4.7, reviews:5621, icon:"🏃", badge:"Performance", desc:"BOOST midsole technology. Primeknit+ upper. LEP system for energy return. The ultimate running shoe." },
  { id:26, name:"Korean Beauty Skincare Set", price:149.00, orig:185.00, cat:"Beauty", country:"Korea", rating:4.8, reviews:4231, icon:"🌿", badge:"K-Beauty", desc:"7-piece routine. Hydration ampoule, essence, serum, moisturizer. Centella Asiatica formula. Dermatologist tested." },
  { id:27, name:"Dolce & Gabbana Sunglasses", price:320.00, orig:380.00, cat:"Fashion", country:"Italy", rating:4.7, reviews:1023, icon:"🕶️", badge:"Designer", desc:"Gold-tone DG logo. Gradient lens. Handmade acetate frame. 100% UV protection. Case and certificate included." },
  { id:28, name:"Brazilian Açaí Powder (Organic)", price:55.00, orig:65.00, cat:"Food & Gourmet", country:"Brazil", rating:4.8, reviews:1567, icon:"🫐", badge:"Superfood", desc:"Freeze-dried wild-harvested açaí. High in antioxidants. No fillers. 500g. Amazon rainforest sourced. Certified organic." },
  { id:29, name:"Murano Glass Vase (Handblown)", price:395.00, orig:450.00, cat:"Home", country:"Italy", rating:5.0, reviews:287, icon:"🏺", badge:"Art", desc:"Hand-blown by Venetian master glassblowers on Murano Island. One-of-a-kind patterns. 40cm tall. Certificate included." },
  { id:30, name:"Thai Silk Sarong (Royal Quality)", price:195.00, orig:240.00, cat:"Fashion", country:"Thailand", rating:4.9, reviews:892, icon:"🎀", badge:"Royal", desc:"Jim Thompson quality Thai silk. Hand-woven. Vibrant traditional patterns. 2m × 1.2m. Royal Warrant certified." },
  { id:31, name:"Peruvian Pisco Sour Kit", price:85.00, orig:85.00, cat:"Food & Gourmet", country:"Peru", rating:4.8, reviews:1234, icon:"🍹", badge:"Exclusive", desc:"Artisanal Pisco Quebranta. Handcrafted Peruvian cocktail kit. Premium glassware included. Limited artisanal production." },
  { id:32, name:"Greek Extra Virgin Olive Oil", price:38.00, orig:38.00, cat:"Food & Gourmet", country:"Greece", rating:4.9, reviews:3782, icon:"🫒", badge:"Award-winning", desc:"Koroneiki variety. Cold first extraction. Polyphenol rich. 500ml. From ancient olive groves in Crete, 1000+ years old." },
  { id:33, name:"Egyptian Cotton Sheet Set", price:250.00, orig:320.00, cat:"Home", country:"Egypt", rating:4.9, reviews:2341, icon:"🛏️", badge:"1000TC", desc:"1000 thread count. Extra-long staple cotton. King size. Cool to touch. Sateen weave. Hotel-quality luxury." },
  { id:34, name:"Vietnamese Silk Ao Dai Dress", price:185.00, orig:225.00, cat:"Fashion", country:"Vietnam", rating:4.8, reviews:567, icon:"👘", badge:"Artisan", desc:"Traditional Vietnamese formal wear. Pure silk. Hand-embroidered floral motifs. Custom sizing available. Made in Hanoi." },
  { id:35, name:"DJI Osmo Pocket 3", price:499.00, orig:519.00, cat:"Electronics", country:"China", rating:4.8, reviews:2103, icon:"🎬", badge:"Creator", desc:"1-inch CMOS sensor. ActiveTrack 6.0. 4K/120fps video. Gimbal stabilization. The ultimate pocket cinema camera." },
  { id:36, name:"Australian Merino Wool Sweater", price:165.00, orig:195.00, cat:"Fashion", country:"Australia", rating:4.8, reviews:1892, icon:"🐑", badge:"Sustainable", desc:"Extra-fine 17.5 micron merino. ZQ certified. Buttery soft. Temperature-regulating. Comes in 12 luxury colorways." },
  { id:37, name:"Malagasy Black Pearl Necklace", price:890.00, orig:1100.00, cat:"Jewelry", country:"France", rating:4.9, reviews:321, icon:"📿", badge:"Ocean", desc:"Tahitian black pearls, 9-10mm. Peacock overtone. 18k gold clasp. 45cm strand. Certificate of origin from French Polynesia." },
  { id:38, name:"Mexican Oaxacan Handwoven Rug", price:320.00, orig:380.00, cat:"Home", country:"Mexico", rating:5.0, reviews:412, icon:"🪄", badge:"Handmade", desc:"Natural wool with natural dyes. Zapotec geometric patterns. Woven on traditional foot looms. 3ft × 5ft. Fair trade." },
  { id:39, name:"Chanel No.5 Eau de Parfum", price:135.00, orig:135.00, cat:"Beauty", country:"France", rating:4.9, reviews:6723, icon:"💐", badge:"Iconic", desc:"The most famous perfume in history. Aldehydic floral. Rose, jasmine, sandalwood, vanilla. 50ml EDP. Timeless elegance." },
  { id:40, name:"Swiss Miss SPF50 Ski Suit", price:890.00, orig:1050.00, cat:"Fashion", country:"Switzerland", rating:4.7, reviews:234, icon:"⛷️", badge:"Pro", desc:"Waterproof/breathable RECCO® equipped. Articulated fit. Pit zips. Helmet-compatible hood. Competition tested." },
  { id:41, name:"Nigerian Kente Cloth Set", price:145.00, orig:145.00, cat:"Fashion", country:"Nigeria", rating:4.9, reviews:678, icon:"🌍", badge:"Cultural", desc:"Authentic hand-woven Kente from Ghanaian artisans. Vibrant geometric patterns symbolizing royalty. 6-yard set." },
  { id:42, name:"Portugal Azulejo Tile Set (20pc)", price:95.00, orig:120.00, cat:"Home", country:"Portugal", rating:4.9, reviews:1102, icon:"🔷", badge:"Heritage", desc:"Hand-painted ceramic azulejo tiles. Traditional blue and white patterns. 20×20cm each. 20 pieces. Lisbon craft heritage." },
  { id:43, name:"Argentine Leather Briefcase", price:425.00, orig:500.00, cat:"Fashion", country:"Argentina", rating:4.9, reviews:567, icon:"💼", badge:"Handcrafted", desc:"Full-grain Cordobés leather. Brass hardware. Laptop sleeve. 15 litre capacity. Hand-stitched by Buenos Aires artisans." },
  { id:44, name:"Tahitian Vanilla Beans (12pk)", price:49.00, orig:49.00, cat:"Food & Gourmet", country:"France", rating:5.0, reviews:2891, icon:"🌿", badge:"Gourmet", desc:"Grade A Tahitian vanilla. Plump, moist beans with floral cherry notes. 15-20cm long. Certified organic. Chef favourite." },
  { id:45, name:"Manuka Honey (MGO 840+)", price:89.00, orig:110.00, cat:"Food & Gourmet", country:"Australia", rating:4.9, reviews:3421, icon:"🍯", badge:"Medicinal", desc:"New Zealand Manuka honey. MGO 840+ certified. 500g jar. UMF® 20+. The highest potency available. Therapeutic grade." },
];

const CATS = ["All","Electronics","Fashion","Jewelry","Beauty","Food & Gourmet","Home"];

function useCart() {
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem("kings-v2") || "[]"); } catch { return []; }
  });
  useEffect(() => { try { localStorage.setItem("kings-v2", JSON.stringify(items)); } catch {} }, [items]);
  const add = (p) => setItems(prev => {
    const ex = prev.find(i => i.id === p.id);
    if (ex) return prev.map(i => i.id === p.id ? { ...i, qty: i.qty+1 } : i);
    return [...prev, { ...p, qty: 1 }];
  });
  const remove = (id) => setItems(prev => prev.filter(i => i.id !== id));
  const update = (id, qty) => setItems(prev => qty < 1 ? prev.filter(i => i.id !== id) : prev.map(i => i.id === id ? { ...i, qty } : i));
  const clear = () => setItems([]);
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);
  return { items, add, remove, update, clear, total, count };
}

function Toast({ msg, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2800); return () => clearTimeout(t); }, []);
  return (
    <div style={{ position:"fixed", bottom:32, left:"50%", transform:"translateX(-50%)", background:C2, border:`1px solid ${G}`, color:WT, padding:"14px 28px", borderRadius:50, zIndex:9999, fontFamily:"'Cormorant Garamond', serif", fontSize:16, letterSpacing:"0.5px", boxShadow:`0 0 30px ${G}44`, whiteSpace:"nowrap" }}>
      ✦ {msg}
    </div>
  );
}

function StarRating({ r }) {
  return <span style={{ color: G, fontSize: 13, letterSpacing: 2 }}>{"★".repeat(Math.floor(r))}{"☆".repeat(5 - Math.floor(r))}</span>;
}

function ProductCard({ p, onView, onAdd }) {
  const [hov, setHov] = useState(false);
  const disc = p.orig && p.orig > p.price ? Math.round((1 - p.price/p.orig)*100) : 0;
  return (
    <div onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ background: hov ? C2 : C1, border: `1px solid ${hov ? G : "#2a2a2a"}`, borderRadius: 16, overflow:"hidden", transition:"all 0.3s ease", transform: hov ? "translateY(-6px)" : "none", cursor:"pointer", display:"flex", flexDirection:"column" }}>
      <div onClick={() => onView(p)} style={{ padding:"32px 24px 20px", textAlign:"center" }}>
        <div style={{ fontSize: 64, marginBottom: 8, filter: hov ? `drop-shadow(0 0 20px ${G}88)` : "none", transition:"all 0.3s" }}>{p.icon}</div>
        {p.badge && <div style={{ display:"inline-block", background:`${G}22`, border:`1px solid ${G}55`, color:G, fontSize:10, letterSpacing:2, padding:"3px 10px", borderRadius:20, marginBottom:10, fontFamily:"'Cormorant Garamond',serif", textTransform:"uppercase" }}>{p.badge}</div>}
        <div style={{ color:GR, fontSize:11, letterSpacing:2, marginBottom:6, fontFamily:"monospace" }}>{FLAGS[p.country] || "🌍"} {p.country?.toUpperCase()}</div>
        <div style={{ color: WT, fontSize: 15, fontWeight:600, fontFamily:"'Playfair Display',serif", lineHeight:1.3, marginBottom:8, minHeight:40 }}>{p.name}</div>
        <StarRating r={p.rating} />
        <div style={{ color:GR, fontSize:11, marginTop:2 }}>({p.reviews?.toLocaleString()} reviews)</div>
      </div>
      <div style={{ padding:"0 24px 20px", marginTop:"auto" }}>
        <div style={{ display:"flex", alignItems:"baseline", gap:8, marginBottom:14, justifyContent:"center" }}>
          <span style={{ color:GL, fontSize:22, fontWeight:700, fontFamily:"'Playfair Display',serif" }}>${p.price.toLocaleString()}</span>
          {disc > 0 && <><span style={{ color:GR2, fontSize:13, textDecoration:"line-through" }}>${p.orig.toLocaleString()}</span><span style={{ color:"#e85d4a", fontSize:11, fontWeight:600 }}>-{disc}%</span></>}
        </div>
        <button onClick={(e) => { e.stopPropagation(); onAdd(p); }}
          style={{ width:"100%", background:`linear-gradient(135deg, ${G}, ${GD})`, border:"none", color:BG, padding:"11px", borderRadius:50, cursor:"pointer", fontWeight:700, fontSize:13, letterSpacing:1.5, fontFamily:"'Cormorant Garamond',serif", transition:"opacity 0.2s" }}
          onMouseEnter={e => e.target.style.opacity="0.85"} onMouseLeave={e => e.target.style.opacity="1"}>
          ADD TO CART ✦
        </button>
      </div>
    </div>
  );
}

function CartSidebar({ cart, onClose, onCheckout }) {
  return (
    <div style={{ position:"fixed", inset:0, zIndex:1000 }}>
      <div onClick={onClose} style={{ position:"absolute", inset:0, background:"rgba(0,0,0,0.7)" }} />
      <div style={{ position:"absolute", right:0, top:0, bottom:0, width: Math.min(480, window.innerWidth), background:C1, display:"flex", flexDirection:"column", boxShadow:`-10px 0 40px #000` }}>
        <div style={{ padding:"24px 28px", borderBottom:`1px solid #2a2a2a`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div style={{ color:G, fontFamily:"'Playfair Display',serif", fontSize:22, letterSpacing:1 }}>Your Cart ✦</div>
          <button onClick={onClose} style={{ background:"none", border:`1px solid #333`, color:GR, width:36, height:36, borderRadius:"50%", cursor:"pointer", fontSize:16 }}>✕</button>
        </div>
        <div style={{ flex:1, overflowY:"auto", padding:"20px 28px" }}>
          {cart.items.length === 0
            ? <div style={{ textAlign:"center", color:GR, paddingTop:80, fontFamily:"'Cormorant Garamond',serif", fontSize:18 }}>Your cart is empty.<br/><span style={{ fontSize:40 }}>🛍️</span></div>
            : cart.items.map(item => (
              <div key={item.id} style={{ display:"flex", gap:16, padding:"16px 0", borderBottom:`1px solid #1e1e1e`, alignItems:"center" }}>
                <div style={{ fontSize:36, width:56, textAlign:"center" }}>{item.icon}</div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ color:WT, fontSize:13, fontWeight:600, fontFamily:"'Playfair Display',serif", marginBottom:4, lineHeight:1.3 }}>{item.name}</div>
                  <div style={{ color:G, fontSize:13, fontWeight:600 }}>${(item.price * item.qty).toFixed(2)}</div>
                  <div style={{ color:GR, fontSize:11 }}>${item.price} each</div>
                </div>
                <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:6 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8, background:C3, borderRadius:20, padding:"4px 10px" }}>
                    <button onClick={() => cart.update(item.id, item.qty-1)} style={{ background:"none", border:"none", color:G, cursor:"pointer", fontSize:16, lineHeight:1 }}>−</button>
                    <span style={{ color:WT, fontSize:14, minWidth:20, textAlign:"center" }}>{item.qty}</span>
                    <button onClick={() => cart.update(item.id, item.qty+1)} style={{ background:"none", border:"none", color:G, cursor:"pointer", fontSize:16, lineHeight:1 }}>+</button>
                  </div>
                  <button onClick={() => cart.remove(item.id)} style={{ background:"none", border:"none", color:"#e85d4a", cursor:"pointer", fontSize:11, letterSpacing:1 }}>REMOVE</button>
                </div>
              </div>
            ))
          }
        </div>
        {cart.items.length > 0 && (
          <div style={{ padding:"20px 28px", borderTop:`1px solid #2a2a2a` }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
              <span style={{ color:GR, fontFamily:"'Cormorant Garamond',serif" }}>Subtotal ({cart.count} items)</span>
              <span style={{ color:WT, fontWeight:700 }}>${cart.total.toFixed(2)}</span>
            </div>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
              <span style={{ color:GR, fontSize:12 }}>Worldwide Shipping</span>
              <span style={{ color:"#4caf50", fontSize:12 }}>FREE</span>
            </div>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:20, paddingTop:12, borderTop:`1px solid #2a2a2a` }}>
              <span style={{ color:G, fontFamily:"'Playfair Display',serif", fontSize:16 }}>Total</span>
              <span style={{ color:GL, fontFamily:"'Playfair Display',serif", fontSize:22, fontWeight:700 }}>${cart.total.toFixed(2)}</span>
            </div>
            <button onClick={onCheckout} style={{ width:"100%", background:`linear-gradient(135deg, ${G}, ${GD})`, border:"none", color:BG, padding:"15px", borderRadius:50, cursor:"pointer", fontWeight:700, fontSize:15, letterSpacing:2, fontFamily:"'Cormorant Garamond',serif" }}>
              PROCEED TO CHECKOUT
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ProductModal({ p, onClose, onAdd }) {
  return (
    <div style={{ position:"fixed", inset:0, zIndex:2000, display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div onClick={onClose} style={{ position:"absolute", inset:0, background:"rgba(0,0,0,0.85)" }} />
      <div style={{ position:"relative", background:C1, borderRadius:20, border:`1px solid ${G}55`, width:"min(640px, 95vw)", maxHeight:"90vh", overflowY:"auto", padding:0 }}>
        <button onClick={onClose} style={{ position:"absolute", top:16, right:16, background:C3, border:`1px solid #333`, color:GR, width:36, height:36, borderRadius:"50%", cursor:"pointer", fontSize:16, zIndex:1 }}>✕</button>
        <div style={{ padding:"48px 40px 32px", textAlign:"center", background:`linear-gradient(180deg, #1a1500 0%, ${C1} 100%)` }}>
          <div style={{ fontSize:80, marginBottom:12, filter:`drop-shadow(0 0 30px ${G}66)` }}>{p.icon}</div>
          {p.badge && <div style={{ display:"inline-block", background:`${G}22`, border:`1px solid ${G}`, color:G, fontSize:10, letterSpacing:3, padding:"4px 14px", borderRadius:20, marginBottom:12, fontFamily:"monospace", textTransform:"uppercase" }}>{p.badge}</div>}
          <div style={{ color:GR, fontSize:12, letterSpacing:3, marginBottom:8, fontFamily:"monospace" }}>{FLAGS[p.country] || "🌍"} {p.country?.toUpperCase()}</div>
          <h2 style={{ color:WT, fontFamily:"'Playfair Display',serif", fontSize:26, fontWeight:700, marginBottom:12, lineHeight:1.3 }}>{p.name}</h2>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:10, marginBottom:20 }}>
            <StarRating r={p.rating} />
            <span style={{ color:G, fontWeight:700 }}>{p.rating}</span>
            <span style={{ color:GR, fontSize:12 }}>• {p.reviews?.toLocaleString()} verified reviews</span>
          </div>
        </div>
        <div style={{ padding:"0 40px 32px" }}>
          <p style={{ color:"#ccc", fontFamily:"'Cormorant Garamond',serif", fontSize:17, lineHeight:1.7, marginBottom:28, textAlign:"center" }}>{p.desc}</p>
          <div style={{ display:"flex", gap:12, justifyContent:"center", alignItems:"baseline", marginBottom:28 }}>
            <span style={{ color:GL, fontSize:36, fontWeight:700, fontFamily:"'Playfair Display',serif" }}>${p.price.toLocaleString()}</span>
            {p.orig > p.price && <><span style={{ color:GR2, fontSize:18, textDecoration:"line-through" }}>${p.orig.toLocaleString()}</span><span style={{ background:"#e85d4a22", color:"#e85d4a", fontSize:12, padding:"3px 10px", borderRadius:20 }}>SAVE {Math.round((1-p.price/p.orig)*100)}%</span></>}
          </div>
          <div style={{ display:"flex", gap:8, justifyContent:"center", flexWrap:"wrap", marginBottom:24 }}>
            {["🚚 Free Worldwide Shipping","🔄 30-Day Returns","🛡️ Authenticity Guarantee","💳 Secure Payment"].map(f => (
              <span key={f} style={{ background:C3, border:`1px solid #333`, color:GR, fontSize:11, padding:"5px 12px", borderRadius:20, letterSpacing:0.5 }}>{f}</span>
            ))}
          </div>
          <button onClick={() => { onAdd(p); onClose(); }}
            style={{ width:"100%", background:`linear-gradient(135deg, ${G}, ${GD})`, border:"none", color:BG, padding:"16px", borderRadius:50, cursor:"pointer", fontWeight:700, fontSize:15, letterSpacing:2, fontFamily:"'Cormorant Garamond',serif" }}>
            ADD TO CART ✦
          </button>
        </div>
      </div>
    </div>
  );
}

function CheckoutPage({ cart, onSuccess, onBack }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ name:"", email:"", phone:"", address:"", city:"", country:"", zip:"", payment:"card", card:"", expiry:"", cvv:"" });
  const [loading, setLoading] = useState(false);
  const F = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const inp = (label, key, ph, type="text") => (
    <div style={{ marginBottom:16 }}>
      <label style={{ color:GR, fontSize:11, letterSpacing:2, display:"block", marginBottom:6, fontFamily:"monospace", textTransform:"uppercase" }}>{label}</label>
      <input type={type} value={form[key]} onChange={e => F(key, e.target.value)} placeholder={ph}
        style={{ width:"100%", background:C3, border:`1px solid #333`, color:WT, padding:"12px 16px", borderRadius:10, fontSize:14, boxSizing:"border-box", outline:"none", fontFamily:"'Cormorant Garamond',serif" }}
        onFocus={e => e.target.style.borderColor=G} onBlur={e => e.target.style.borderColor="#333"} />
    </div>
  );
  const handlePay = () => {
    setLoading(true);
    setTimeout(() => { setLoading(false); onSuccess(); }, 2200);
  };
  return (
    <div style={{ maxWidth:640, margin:"0 auto", padding:"40px 20px" }}>
      <button onClick={onBack} style={{ background:"none", border:"none", color:G, cursor:"pointer", fontSize:13, letterSpacing:2, marginBottom:28, fontFamily:"monospace" }}>← BACK TO CART</button>
      <h2 style={{ color:WT, fontFamily:"'Playfair Display',serif", fontSize:32, marginBottom:8 }}>Checkout</h2>
      <div style={{ color:GR, marginBottom:32, fontFamily:"'Cormorant Garamond',serif", fontSize:16 }}>Secure worldwide delivery from Kings International Store</div>
      <div style={{ display:"flex", gap:8, marginBottom:36 }}>
        {["Shipping","Payment","Confirm"].map((s,i) => (
          <div key={s} style={{ flex:1, textAlign:"center" }}>
            <div style={{ width:36, height:36, borderRadius:"50%", margin:"0 auto 6px", display:"flex", alignItems:"center", justifyContent:"center", background: step > i ? G : step === i+1 ? `${G}33` : C3, border:`2px solid ${step >= i+1 ? G : "#333"}`, color: step > i ? BG : step === i+1 ? G : GR, fontWeight:700, fontSize:14 }}>{step > i ? "✓" : i+1}</div>
            <div style={{ color: step >= i+1 ? G : GR, fontSize:11, letterSpacing:1, fontFamily:"monospace" }}>{s.toUpperCase()}</div>
          </div>
        ))}
      </div>
      {step === 1 && (
        <div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
            {inp("Full Name","name","Your full name")}
            {inp("Email","email","email@example.com","email")}
            {inp("Phone","phone","+1 234 567 8900","tel")}
            {inp("Country","country","Country")}
          </div>
          {inp("Street Address","address","Street address, apartment, etc.")}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
            {inp("City","city","City")}
            {inp("ZIP / Postal Code","zip","ZIP Code")}
          </div>
          <button onClick={() => setStep(2)} style={{ width:"100%", background:`linear-gradient(135deg,${G},${GD})`, border:"none", color:BG, padding:"15px", borderRadius:50, cursor:"pointer", fontWeight:700, fontSize:14, letterSpacing:2, fontFamily:"'Cormorant Garamond',serif", marginTop:8 }}>
            CONTINUE TO PAYMENT →
          </button>
        </div>
      )}
      {step === 2 && (
        <div>
          <div style={{ marginBottom:20 }}>
            <label style={{ color:GR, fontSize:11, letterSpacing:2, display:"block", marginBottom:10, fontFamily:"monospace" }}>PAYMENT METHOD</label>
            {[["card","💳 Credit / Debit Card"],["paypal","🅿️ PayPal"],["cod","📦 Cash on Delivery"]].map(([v,l]) => (
              <div key={v} onClick={() => F("payment",v)} style={{ display:"flex", alignItems:"center", gap:12, padding:"14px 16px", border:`1px solid ${form.payment===v ? G : "#333"}`, borderRadius:10, marginBottom:8, cursor:"pointer", background: form.payment===v ? `${G}11` : C3 }}>
                <div style={{ width:18, height:18, borderRadius:"50%", border:`2px solid ${form.payment===v ? G : "#555"}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                  {form.payment===v && <div style={{ width:8, height:8, borderRadius:"50%", background:G }} />}
                </div>
                <span style={{ color:form.payment===v ? G : WT, fontFamily:"'Cormorant Garamond',serif", fontSize:15 }}>{l}</span>
              </div>
            ))}
          </div>
          {form.payment === "card" && (
            <>
              {inp("Card Number","card","4242 4242 4242 4242")}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
                {inp("Expiry","expiry","MM / YY")}
                {inp("CVV","cvv","123")}
              </div>
            </>
          )}
          <div style={{ background:C3, border:`1px solid #2a2a2a`, borderRadius:12, padding:"16px 20px", marginBottom:20 }}>
            {cart.items.map(i => (
              <div key={i.id} style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                <span style={{ color:GR, fontSize:13, fontFamily:"'Cormorant Garamond',serif" }}>{i.icon} {i.name} ×{i.qty}</span>
                <span style={{ color:WT, fontSize:13 }}>${(i.price*i.qty).toFixed(2)}</span>
              </div>
            ))}
            <div style={{ borderTop:`1px solid #333`, paddingTop:12, marginTop:8, display:"flex", justifyContent:"space-between" }}>
              <span style={{ color:G, fontFamily:"'Playfair Display',serif" }}>Total</span>
              <span style={{ color:GL, fontFamily:"'Playfair Display',serif", fontWeight:700, fontSize:18 }}>${cart.total.toFixed(2)}</span>
            </div>
          </div>
          <button onClick={handlePay} disabled={loading} style={{ width:"100%", background: loading ? "#333" : `linear-gradient(135deg,${G},${GD})`, border:"none", color: loading ? GR : BG, padding:"15px", borderRadius:50, cursor: loading ? "default" : "pointer", fontWeight:700, fontSize:14, letterSpacing:2, fontFamily:"'Cormorant Garamond',serif" }}>
            {loading ? "PROCESSING PAYMENT..." : `PAY $${cart.total.toFixed(2)} SECURELY`}
          </button>
        </div>
      )}
    </div>
  );
}

function OrderSuccess({ onHome }) {
  return (
    <div style={{ maxWidth:540, margin:"80px auto", textAlign:"center", padding:"0 20px" }}>
      <div style={{ fontSize:72, marginBottom:20, animation:"pulse 2s ease-in-out infinite" }}>👑</div>
      <h2 style={{ color:G, fontFamily:"'Playfair Display',serif", fontSize:36, marginBottom:12 }}>Order Confirmed!</h2>
      <p style={{ color:"#ccc", fontFamily:"'Cormorant Garamond',serif", fontSize:18, lineHeight:1.7, marginBottom:32 }}>
        Thank you for your royal purchase. Your order is being prepared and will be shipped worldwide with care and elegance.
      </p>
      <div style={{ background:C1, border:`1px solid ${G}55`, borderRadius:16, padding:"24px 32px", marginBottom:32 }}>
        <div style={{ color:GR, fontSize:11, letterSpacing:3, marginBottom:12, fontFamily:"monospace" }}>ORDER STATUS</div>
        {[["Order Received","✓",true],["Processing","◐",false],["Shipped","○",false],["Delivered","○",false]].map(([s,ic,done]) => (
          <div key={s} style={{ display:"flex", alignItems:"center", gap:12, marginBottom:8 }}>
            <span style={{ color: done ? G : GR, fontSize:16 }}>{ic}</span>
            <span style={{ color: done ? WT : GR, fontFamily:"'Cormorant Garamond',serif", fontSize:15 }}>{s}</span>
          </div>
        ))}
      </div>
      <button onClick={onHome} style={{ background:`linear-gradient(135deg,${G},${GD})`, border:"none", color:BG, padding:"14px 40px", borderRadius:50, cursor:"pointer", fontWeight:700, fontSize:14, letterSpacing:2, fontFamily:"'Cormorant Garamond',serif" }}>
        CONTINUE SHOPPING ✦
      </button>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState("home");
  const [cat, setCat] = useState("All");
  const [sort, setSort] = useState("featured");
  const [search, setSearch] = useState("");
  const [maxPrice, setMaxPrice] = useState(6000);
  const [cartOpen, setCartOpen] = useState(false);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [heroAnim, setHeroAnim] = useState(false);
  const cart = useCart();

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700;900&family=Cormorant+Garamond:wght@300;400;600&display=swap";
    document.head.appendChild(link);
    const style = document.createElement("style");
    style.textContent = `* { box-sizing: border-box; margin: 0; padding: 0; scrollbar-width: thin; scrollbar-color: ${G} ${C1}; } @keyframes fadeUp { from { opacity:0; transform: translateY(30px); } to { opacity:1; transform: translateY(0); } } @keyframes shimmer { 0%,100% { opacity:1; } 50% { opacity:0.6; } } @keyframes pulse { 0%,100% { transform:scale(1); } 50% { transform:scale(1.05); } } @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`;
    document.head.appendChild(style);
    setTimeout(() => setHeroAnim(true), 100);
  }, []);

  const addToCart = (p) => { cart.add(p); setToast(`${p.name} added to cart`); };

  const filtered = PRODUCTS.filter(p => {
    if (cat !== "All" && p.cat !== cat) return false;
    if (p.price > maxPrice) return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase()) && !p.country?.toLowerCase().includes(search.toLowerCase()) && !p.cat.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }).sort((a,b) => {
    if (sort === "price-low") return a.price - b.price;
    if (sort === "price-high") return b.price - a.price;
    if (sort === "rating") return b.rating - a.rating;
    return 0;
  });

  const navStyle = { position:"sticky", top:0, zIndex:500, background:`${BG}ee`, borderBottom:`1px solid ${G}33`, backdropFilter:"blur(12px)", padding:"0 32px", display:"flex", alignItems:"center", justifyContent:"space-between", height:70 };

  const featured = PRODUCTS.filter(p => p.badge === "Bestseller" || p.badge === "Luxury" || p.badge === "New").slice(0,6);
  const byCountry = {};
  PRODUCTS.forEach(p => { if (p.country) { if (!byCountry[p.country]) byCountry[p.country] = []; byCountry[p.country].push(p); }});
  const topCountries = Object.entries(byCountry).sort((a,b) => b[1].length - a[1].length).slice(0,8);

  return (
    <div style={{ background: BG, minHeight:"100vh", color: WT, fontFamily:"'Cormorant Garamond', serif", fontSize:16 }}>
      <nav style={navStyle}>
        <div onClick={() => setPage("home")} style={{ cursor:"pointer", display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ fontSize:24 }}>👑</span>
          <div>
            <div style={{ color:G, fontFamily:"'Playfair Display',serif", fontSize:18, fontWeight:700, letterSpacing:1, lineHeight:1.1 }}>Kings International</div>
            <div style={{ color:GR, fontSize:9, letterSpacing:4, fontFamily:"monospace" }}>GLOBAL LUXURY STORE</div>
          </div>
        </div>
        <div style={{ display:"flex", gap:28, alignItems:"center" }}>
          {[["home","Home"],["products","Shop All"]].map(([p,l]) => (
            <button key={p} onClick={() => setPage(p)} style={{ background:"none", border:"none", color: page===p ? G : GR, cursor:"pointer", fontSize:13, letterSpacing:2, fontFamily:"monospace", textTransform:"uppercase", transition:"color 0.2s" }}>{l}</button>
          ))}
          <div style={{ position:"relative", cursor:"pointer" }} onClick={() => setCartOpen(true)}>
            <button style={{ background:"none", border:`1px solid ${G}55`, color:G, padding:"8px 18px", borderRadius:50, cursor:"pointer", fontSize:13, letterSpacing:1, fontFamily:"monospace", display:"flex", alignItems:"center", gap:8 }}>
              🛍️ Cart
              {cart.count > 0 && <span style={{ background:G, color:BG, borderRadius:"50%", width:20, height:20, display:"inline-flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:700 }}>{cart.count}</span>}
            </button>
          </div>
        </div>
      </nav>

      {page === "home" && (
        <div>
          <div style={{ minHeight:"92vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", textAlign:"center", padding:"60px 20px", position:"relative", overflow:"hidden" }}>
            <div style={{ position:"absolute", inset:0, background:`radial-gradient(ellipse at 50% 50%, ${G}15 0%, transparent 70%)`, pointerEvents:"none" }} />
            <div style={{ position:"absolute", top:"20%", left:"10%", width:200, height:200, border:`1px solid ${G}15`, borderRadius:"50%", pointerEvents:"none" }} />
            <div style={{ position:"absolute", bottom:"20%", right:"10%", width:300, height:300, border:`1px solid ${G}10`, borderRadius:"50%", pointerEvents:"none" }} />
            <div style={{ opacity: heroAnim ? 1 : 0, transform: heroAnim ? "none" : "translateY(40px)", transition:"all 1s ease", marginBottom:16 }}>
              <div style={{ color:GR, fontSize:12, letterSpacing:6, fontFamily:"monospace", marginBottom:20 }}>✦ WELCOME TO ✦</div>
              <h1 style={{ fontFamily:"'Playfair Display',serif", fontSize:"clamp(48px,8vw,96px)", fontWeight:900, lineHeight:1.05, marginBottom:0 }}>
                <span style={{ color:WT }}>Kings</span><br/>
                <span style={{ color:G }}>International</span><br/>
                <span style={{ color:WT, fontSize:"0.6em", fontWeight:400, letterSpacing:4 }}>STORE</span>
              </h1>
            </div>
            <div style={{ opacity: heroAnim ? 1 : 0, transition:"all 1s ease 0.4s", transitionDelay:"0.4s" }}>
              <p style={{ color:"#aaa", fontSize:"clamp(16px,2.5vw,20px)", maxWidth:600, lineHeight:1.8, marginBottom:12 }}>
                The world's finest products, curated from <span style={{ color:G }}>{Object.keys(byCountry).length}+ countries</span> for the discerning global citizen.
              </p>
              <div style={{ display:"flex", gap:32, justifyContent:"center", marginBottom:40, flexWrap:"wrap" }}>
                {[["45+","Countries"],["200+","Products"],["∞","Free Shipping"]].map(([n,l]) => (
                  <div key={l} style={{ textAlign:"center" }}>
                    <div style={{ color:G, fontFamily:"'Playfair Display',serif", fontSize:28, fontWeight:700 }}>{n}</div>
                    <div style={{ color:GR, fontSize:11, letterSpacing:3, fontFamily:"monospace" }}>{l}</div>
                  </div>
                ))}
              </div>
              <div style={{ display:"flex", gap:12, justifyContent:"center", flexWrap:"wrap" }}>
                <button onClick={() => setPage("products")} style={{ background:`linear-gradient(135deg,${G},${GD})`, border:"none", color:BG, padding:"16px 40px", borderRadius:50, cursor:"pointer", fontWeight:700, fontSize:15, letterSpacing:2, fontFamily:"'Cormorant Garamond',serif" }}>
                  EXPLORE COLLECTION ✦
                </button>
                <button onClick={() => { setPage("products"); setCat("Luxury"); }} style={{ background:"none", border:`1px solid ${G}`, color:G, padding:"16px 32px", borderRadius:50, cursor:"pointer", fontSize:15, letterSpacing:1, fontFamily:"'Cormorant Garamond',serif" }}>
                  View Luxury
                </button>
              </div>
            </div>
          </div>

          <div style={{ padding:"60px 32px" }}>
            <div style={{ textAlign:"center", marginBottom:40 }}>
              <div style={{ color:GR, fontSize:11, letterSpacing:4, fontFamily:"monospace", marginBottom:10 }}>HAND-PICKED</div>
              <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:36, color:WT, marginBottom:0 }}>Featured Worldwide</h2>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(280px,1fr))", gap:20 }}>
              {featured.map(p => <ProductCard key={p.id} p={p} onView={setModal} onAdd={addToCart} />)}
            </div>
            <div style={{ textAlign:"center", marginTop:36 }}>
              <button onClick={() => setPage("products")} style={{ background:"none", border:`1px solid ${G}55`, color:G, padding:"12px 36px", borderRadius:50, cursor:"pointer", fontSize:13, letterSpacing:2, fontFamily:"monospace" }}>
                VIEW ALL PRODUCTS →
              </button>
            </div>
          </div>

          <div style={{ padding:"60px 32px", background:C1 }}>
            <div style={{ textAlign:"center", marginBottom:40 }}>
              <div style={{ color:GR, fontSize:11, letterSpacing:4, fontFamily:"monospace", marginBottom:10 }}>SHOP BY ORIGIN</div>
              <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:36, color:WT }}>Around the World</h2>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(160px,1fr))", gap:12 }}>
              {topCountries.map(([country, prods]) => (
                <div key={country} onClick={() => { setSearch(country); setPage("products"); }}
                  style={{ background:C2, border:`1px solid #2a2a2a`, borderRadius:12, padding:"20px 16px", textAlign:"center", cursor:"pointer", transition:"all 0.2s" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor=G; e.currentTarget.style.transform="translateY(-4px)"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor="#2a2a2a"; e.currentTarget.style.transform="none"; }}>
                  <div style={{ fontSize:32, marginBottom:8 }}>{FLAGS[country] || "🌍"}</div>
                  <div style={{ color:WT, fontSize:13, fontWeight:600, fontFamily:"'Playfair Display',serif", marginBottom:4 }}>{country}</div>
                  <div style={{ color:GR, fontSize:11 }}>{prods.length} products</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ padding:"60px 32px" }}>
            <div style={{ textAlign:"center", marginBottom:40 }}>
              <div style={{ color:GR, fontSize:11, letterSpacing:4, fontFamily:"monospace", marginBottom:10 }}>CATEGORIES</div>
              <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:36, color:WT }}>Shop by Category</h2>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(180px,1fr))", gap:12 }}>
              {[["Electronics","🔌","Japan, Korea, USA"],["Fashion","👗","Italy, France, Spain"],["Jewelry","💍","Dubai, Switzerland"],["Beauty","🌹","France, Korea, Morocco"],["Food & Gourmet","🍽️","Italy, France, India"],["Home","🏡","Turkey, Morocco, Egypt"]].map(([c,ic,desc]) => (
                <div key={c} onClick={() => { setCat(c); setPage("products"); }}
                  style={{ background:C1, border:`1px solid #222`, borderRadius:14, padding:"24px 16px", textAlign:"center", cursor:"pointer", transition:"all 0.2s" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor=G; e.currentTarget.style.background=C2; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor="#222"; e.currentTarget.style.background=C1; }}>
                  <div style={{ fontSize:36, marginBottom:10 }}>{ic}</div>
                  <div style={{ color:G, fontFamily:"'Playfair Display',serif", fontSize:14, fontWeight:700, marginBottom:4 }}>{c}</div>
                  <div style={{ color:GR, fontSize:11 }}>{desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ padding:"60px 32px", background:`linear-gradient(135deg, #1a1200, ${C1})`, textAlign:"center" }}>
            <div style={{ color:GR, fontSize:11, letterSpacing:4, fontFamily:"monospace", marginBottom:16 }}>WHY KINGS INTERNATIONAL</div>
            <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:32, color:WT, marginBottom:40 }}>The Royal Promise</h2>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(200px,1fr))", gap:20, maxWidth:900, margin:"0 auto" }}>
              {[["🌍","Global Curation","Products sourced from 45+ countries"],["✓","Authenticity Guaranteed","Every product verified and certified"],["🚚","Free Worldwide Shipping","No minimum order. Always free."],["🔄","30-Day Returns","Hassle-free returns worldwide"],["🔒","Secure Payments","Bank-grade encryption on all orders"],["👑","Royal Service","24/7 concierge customer support"]].map(([ic,t,d]) => (
                <div key={t} style={{ background:C2, borderRadius:14, padding:"24px 20px", border:`1px solid #2a2a2a` }}>
                  <div style={{ fontSize:32, marginBottom:12 }}>{ic}</div>
                  <div style={{ color:G, fontFamily:"'Playfair Display',serif", fontSize:15, fontWeight:700, marginBottom:8 }}>{t}</div>
                  <div style={{ color:GR, fontSize:13 }}>{d}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ padding:"40px 32px", borderTop:`1px solid #1a1a1a`, textAlign:"center" }}>
            <div style={{ color:G, fontFamily:"'Playfair Display',serif", fontSize:18, marginBottom:6 }}>👑 Kings International Store</div>
            <div style={{ color:GR, fontSize:12, letterSpacing:2, fontFamily:"monospace" }}>LUXURY GLOBAL MARKETPLACE © {new Date().getFullYear()}</div>
          </div>
        </div>
      )}

      {page === "products" && (
        <div style={{ padding:"32px" }}>
          <div style={{ marginBottom:28 }}>
            <div style={{ color:GR, fontSize:11, letterSpacing:4, fontFamily:"monospace", marginBottom:6 }}>GLOBAL COLLECTION</div>
            <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:36, color:WT, marginBottom:4 }}>All Products</h2>
            <div style={{ color:GR, fontSize:14, fontFamily:"'Cormorant Garamond',serif" }}>Showing {filtered.length} of {PRODUCTS.length} products from around the world</div>
          </div>
          <div style={{ display:"flex", gap:12, flexWrap:"wrap", marginBottom:24, alignItems:"center" }}>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search products, countries..."
              style={{ background:C2, border:`1px solid #333`, color:WT, padding:"10px 18px", borderRadius:50, fontSize:13, fontFamily:"'Cormorant Garamond',serif", minWidth:220, outline:"none" }}
              onFocus={e => e.target.style.borderColor=G} onBlur={e => e.target.style.borderColor="#333"} />
            <select value={cat} onChange={e => setCat(e.target.value)} style={{ background:C2, border:`1px solid #333`, color:WT, padding:"10px 18px", borderRadius:50, fontSize:13, cursor:"pointer", outline:"none" }}>
              {CATS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={sort} onChange={e => setSort(e.target.value)} style={{ background:C2, border:`1px solid #333`, color:WT, padding:"10px 18px", borderRadius:50, fontSize:13, cursor:"pointer", outline:"none" }}>
              <option value="featured">Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
            <div style={{ display:"flex", alignItems:"center", gap:10, background:C2, border:`1px solid #333`, borderRadius:50, padding:"6px 18px" }}>
              <span style={{ color:GR, fontSize:12, fontFamily:"monospace" }}>MAX: ${maxPrice.toLocaleString()}</span>
              <input type="range" min={50} max={6000} step={50} value={maxPrice} onChange={e => setMaxPrice(+e.target.value)}
                style={{ width:80, accentColor:G }} />
            </div>
            {(cat !== "All" || search || maxPrice < 6000) && (
              <button onClick={() => { setCat("All"); setSearch(""); setMaxPrice(6000); }} style={{ background:"none", border:`1px solid #e85d4a55`, color:"#e85d4a", padding:"10px 16px", borderRadius:50, cursor:"pointer", fontSize:12, letterSpacing:1, fontFamily:"monospace" }}>
                CLEAR FILTERS ✕
              </button>
            )}
          </div>
          <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:28 }}>
            {CATS.map(c => (
              <button key={c} onClick={() => setCat(c)} style={{ background: cat===c ? G : C2, border:`1px solid ${cat===c ? G : "#333"}`, color: cat===c ? BG : GR, padding:"6px 18px", borderRadius:50, cursor:"pointer", fontSize:12, letterSpacing:1, fontFamily:"monospace", fontWeight: cat===c ? 700 : 400, transition:"all 0.2s" }}>
                {c}
              </button>
            ))}
          </div>
          {filtered.length === 0
            ? <div style={{ textAlign:"center", color:GR, paddingTop:80, fontFamily:"'Cormorant Garamond',serif", fontSize:20 }}>No products found. Try adjusting your filters.</div>
            : <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(280px,1fr))", gap:20 }}>
                {filtered.map(p => <ProductCard key={p.id} p={p} onView={setModal} onAdd={addToCart} />)}
              </div>
          }
        </div>
      )}

      {page === "checkout" && !page.includes("success") && (
        <CheckoutPage cart={cart} onBack={() => { setPage("home"); setCartOpen(true); }} onSuccess={() => { cart.clear(); setPage("success"); }} />
      )}

      {page === "success" && <OrderSuccess onHome={() => setPage("home")} />}

      {cartOpen && <CartSidebar cart={cart} onClose={() => setCartOpen(false)} onCheckout={() => { setCartOpen(false); setPage("checkout"); }} />}
      {modal && <ProductModal p={modal} onClose={() => setModal(null)} onAdd={addToCart} />}
      {toast && <Toast msg={toast} onDone={() => setToast(null)} />}
    </div>
  );
}
