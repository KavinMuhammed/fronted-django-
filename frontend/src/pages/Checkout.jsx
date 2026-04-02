import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../store/cartStore';

export default function Checkout() {
  const { items, getTotal, clearCart } = useCartStore();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const [form, setForm] = useState({
    name: "", email: "", phone: "", address: "", city: "", country: "", zip: "", payment: "card", card: "", expiry: "", cvv: ""
  });

  const updateForm = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const InputField = ({ label, keyName, ph, type = "text" }) => (
    <div className="mb-5">
      <label className="text-gray-500 text-[10px] tracking-[0.2em] uppercase font-mono block mb-2">{label}</label>
      <input 
        type={type} 
        value={form[keyName]} 
        onChange={e => updateForm(keyName, e.target.value)} 
        placeholder={ph}
        className="w-full bg-[#111] border border-[#333] text-white px-5 py-3.5 rounded-xl text-sm font-sans focus:outline-none focus:border-gold/50 transition-colors placeholder:text-gray-600 font-bold"
      />
    </div>
  );

  const handlePay = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setIsSuccess(true);
      clearCart();
    }, 2500);
  };

  if (isSuccess) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[80vh] bg-[#050505] text-center px-6">
        <motion.div 
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", duration: 1 }}
          className="text-8xl mb-8 filter drop-shadow-[0_0_30px_rgba(212,175,55,0.8)]"
        >
          👑
        </motion.div>
        <h2 className="text-gold font-display text-4xl md:text-5xl tracking-widest mb-6">ORDER CONFIRMED</h2>
        <p className="text-gray-400 font-sans tracking-[0.2em] text-xs md:text-sm max-w-lg mb-12 leading-loose">
          THANK YOU FOR YOUR ROYAL PURCHASE. YOUR ORDER IS BEING PREPARED AND WILL BE SHIPPED WORLDWIDE WITH CARE AND ELEGANCE.
        </p>

        {/* Status Tracker */}
        <div className="bg-[#111] border border-white/5 rounded-2xl p-8 mb-12 w-full max-w-md text-left shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-gold/5 to-transparent pointer-events-none" />
          <div className="text-gray-500 font-mono text-[10px] tracking-[0.3em] uppercase mb-8 ml-2">Order Status</div>
          
          <div className="flex flex-col ml-4 relative">
            <div className="absolute top-4 bottom-8 left-2.5 w-px bg-[#333]" />
            {[
              ["Order Received", "✓", true],
              ["Processing", "◐", false],
              ["Shipped", "○", false],
              ["Delivered", "○", false]
            ].map(([s, ic, done], i) => (
              <div key={s} className="flex items-center gap-6 mb-8 last:mb-0 relative z-10">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center border-2 ${done ? 'bg-gold border-gold text-black shadow-[0_0_15px_rgba(212,175,55,0.6)]' : 'bg-[#111] border-[#555] text-transparent'}`}>
                  {done && <span className="text-[10px] font-bold">✓</span>}
                </div>
                <span className={`${done ? 'text-white' : 'text-gray-500'} font-sans tracking-widest text-xs font-bold uppercase`}>{s}</span>
              </div>
            ))}
          </div>
        </div>

        <button 
          onClick={() => navigate('/')} 
          className="bg-transparent border border-gold/50 text-gold px-12 py-4 rounded-full tracking-[0.2em] uppercase text-xs hover:bg-gold hover:text-black transition-colors"
        >
          Return Home ✦
        </button>
      </div>
    );
  }

  if (items.length === 0 && !isSuccess) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[70vh] bg-[#050505] text-center">
         <p className="text-gold font-display text-3xl tracking-[0.2em] mb-6">YOUR CART IS EMPTY</p>
         <button onClick={() => navigate('/shop')} className="border border-gold text-gold px-10 py-4 rounded-full text-[10px] tracking-[0.3em] font-bold hover:bg-gold hover:text-black transition-colors uppercase">
            BACK TO SHOP ✦
         </button>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full bg-[#050505] py-12 lg:py-20 px-6 relative z-10">
      <div className="absolute top-0 left-0 w-full h-[500px] bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.05)_0%,transparent_70%)] pointer-events-none" />
      <div className="container mx-auto max-w-4xl relative z-10">
        
        <button onClick={() => navigate(-1)} className="text-gold font-mono text-[10px] tracking-[0.2em] uppercase mb-8 hover:text-white transition-colors">
          ← Back to Shopping
        </button>

        <h1 className="font-display text-4xl text-white tracking-[0.2em] mb-4">SECURE CHECKOUT</h1>
        <p className="text-gray-500 font-sans text-xs tracking-[0.2em] uppercase mb-16">Global delivery from Kings International Store</p>

        {/* Stepper */}
        <div className="flex justify-between mb-16 relative">
          <div className="absolute top-5 left-[16%] right-[16%] w-[68%] h-px bg-[#333] z-0" />
          <motion.div 
            className="absolute top-5 left-[16%] h-px bg-gold z-0" 
            initial={{ width: 0 }}
            animate={{ width: step === 1 ? '0%' : '68%' }}
            transition={{ duration: 0.6 }}
          />

          {["Shipping Data", "Payment Info", "Confirmation"].map((s, i) => (
            <div key={s} className="flex flex-col items-center relative z-10 w-32">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-500 shadow-lg ${
                step > i ? 'bg-gradient-to-tr from-gold to-gold-dark text-black shadow-[0_0_20px_rgba(212,175,55,0.4)] border-none' : 
                step === i+1 ? 'bg-[#111] border-2 border-gold text-gold shadow-[0_0_15px_rgba(212,175,55,0.2)]' : 
                'bg-[#111] border-2 border-[#333] text-gray-600'
              }`}>
                {step > i ? '✓' : i+1}
              </div>
              <div className={`mt-5 text-[9px] font-bold font-mono tracking-[0.2em] uppercase transition-colors duration-500 ${step >= i+1 ? 'text-gold text-glow' : 'text-gray-600'}`}>
                {s}
              </div>
            </div>
          ))}
        </div>

        {/* Content Box */}
        <div className="bg-[#0a0a0a] border border-white/5 rounded-[2rem] p-8 md:p-12 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-gold via-gold-light to-gold-dark opacity-30" />
          
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.4 }} key="step1">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                  <InputField label="Full Name" keyName="name" ph="Enter your legal name" />
                  <InputField label="Email Address" keyName="email" ph="you@example.com" type="email" />
                  <InputField label="Phone Number" keyName="phone" ph="+1 (555) 000-0000" type="tel" />
                  <InputField label="Country" keyName="country" ph="United States" />
                </div>
                <div className="mt-2">
                  <InputField label="Street Address" keyName="address" ph="123 Luxury Ave, Apt 4B" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 mt-2">
                  <InputField label="City" keyName="city" ph="New York" />
                  <InputField label="Zip / Postal Code" keyName="zip" ph="10001" />
                </div>

                <div className="mt-10 flex justify-end">
                  <button 
                    onClick={() => setStep(2)}
                    className="bg-gold text-black px-10 py-5 rounded-full font-bold text-xs tracking-widest uppercase hover:bg-gold-light transition-colors shadow-[0_0_20px_rgba(212,175,55,0.2)]"
                  >
                    Proceed to Payment →
                  </button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.4 }} key="step2">
                <div className="flex flex-col-reverse md:flex-row gap-12">
                  
                  {/* Left: Payment Form */}
                  <div className="w-full md:w-3/5">
                    <label className="text-gray-500 text-[10px] tracking-[0.2em] uppercase font-mono block mb-6">Payment Method</label>
                    <div className="space-y-4 mb-10">
                      {[
                        { id: 'card', label: 'Credit / Debit Card', icon: '💳' },
                        { id: 'paypal', label: 'PayPal', icon: '🅿️' },
                        { id: 'cod', label: 'Cash on Delivery', icon: '📦' }
                      ].map(m => (
                        <div 
                          key={m.id}
                          onClick={() => updateForm('payment', m.id)}
                          className={`flex items-center gap-5 p-5 rounded-2xl border cursor-pointer transition-all ${
                            form.payment === m.id ? 'bg-gold/10 border-gold shadow-[0_0_25px_rgba(212,175,55,0.15)]' : 'bg-[#111] border-[#333] hover:border-gray-500'
                          }`}
                        >
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${form.payment === m.id ? 'border-gold' : 'border-[#555]'}`}>
                            {form.payment === m.id && <div className="w-2.5 h-2.5 bg-gold rounded-full" />}
                          </div>
                          <span className="text-2xl filter drop-shadow-md">{m.icon}</span>
                          <span className={`font-sans tracking-widest text-xs font-bold uppercase ${form.payment === m.id ? 'text-gold' : 'text-gray-300'}`}>{m.label}</span>
                        </div>
                      ))}
                    </div>

                    {form.payment === 'card' && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="bg-[#111]/80 backdrop-blur-md p-6 rounded-2xl border border-white/5 mb-10">
                        <InputField label="Card Number" keyName="card" ph="0000 0000 0000 0000" />
                        <div className="grid grid-cols-2 gap-6">
                          <InputField label="Expiry Date" keyName="expiry" ph="MM/YY" />
                          <InputField label="CVV" keyName="cvv" ph="123" type="password" />
                        </div>
                      </motion.div>
                    )}
                  </div>

                  {/* Right: Order Summary */}
                  <div className="w-full md:w-2/5">
                    <label className="text-gray-500 text-[10px] tracking-[0.2em] uppercase font-mono block mb-6">Order Summary</label>
                    <div className="bg-[#111] p-6 rounded-2xl border border-[#333] shadow-lg">
                      <div className="space-y-4 mb-6">
                        {items.map(i => (
                          <div key={i.id} className="flex justify-between items-center group">
                            <span className="text-gray-400 text-[11px] font-sans tracking-widest uppercase truncate max-w-[200px] group-hover:text-gold transition-colors">
                              {i.icon} {i.name}
                            </span>
                            <div className="flex gap-3 text-sm">
                              <span className="text-gray-600 font-mono">x{i.qty}</span>
                              <span className="text-white font-bold">${(i.price * i.qty).toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      <div className="border-t border-[#333] pt-6 flex justify-between items-end">
                        <span className="text-gold font-display text-sm tracking-[0.3em]">TOTAL</span>
                        <span className="text-white font-display text-3xl font-bold text-glow">${getTotal().toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-6 mt-4 pt-10 border-t border-white/10">
                  <button 
                    onClick={() => setStep(1)}
                    className="bg-transparent border border-[#333] text-gray-400 px-10 py-5 rounded-full font-bold text-[10px] tracking-[0.3em] uppercase hover:text-white hover:border-gray-500 transition-colors sm:w-auto w-full text-center"
                  >
                    ← Back
                  </button>
                  <button 
                    onClick={handlePay}
                    disabled={loading}
                    className="flex-1 bg-gradient-to-r from-gold to-gold-dark text-black px-10 py-5 rounded-full font-bold text-[11px] tracking-[0.3em] uppercase hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(212,175,55,0.3)] flex justify-center items-center"
                  >
                    {loading ? (
                      <span className="animate-pulse">Processing Order...</span>
                    ) : (
                      `Pay $${getTotal().toLocaleString(undefined, {minimumFractionDigits: 2})} Securely`
                    )}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>
    </div>
  );
}
