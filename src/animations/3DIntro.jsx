import React, { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Points, PointMaterial } from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';

function ParticleSwarm(props) {
  const ref = useRef();
  
  // Create an array of random points in a sphere shape for the galaxy/swarm effect
  const sphere = useMemo(() => {
    const array = new Float32Array(3000 * 3);
    for (let i = 0; i < 3000; i++) {
        // use random spherical distribution
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);
        const r = 1.5 * Math.cbrt(Math.random());

        array[i * 3] = r * Math.sin(phi) * Math.cos(theta);     // x
        array[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta); // y
        array[i * 3 + 2] = r * Math.cos(phi);                   // z
    }
    return array;
  }, []);

  useFrame((state, delta) => {
    if (ref.current) {
      ref.current.rotation.x -= delta / 15;
      ref.current.rotation.y -= delta / 20;
    }
  });

  return (
    <group rotation={[0, 0, Math.PI / 4]}>
      <Points ref={ref} positions={sphere} stride={3} frustumCulled={false} {...props}>
        <PointMaterial transparent color="#D4AF37" size={0.005} sizeAttenuation={true} depthWrite={false} />
      </Points>
    </group>
  );
}

export default function CinematicIntro({ onComplete }) {
  const [show, setShow] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShow(false);
      setTimeout(onComplete, 1200); // give time for the exit animation
    }, 4500); // Duration of the intro
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#050505] overflow-hidden"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.1, filter: 'blur(10px)' }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
        >
          {/* 3D Particle Background */}
          <div className="absolute inset-0">
            <Canvas camera={{ position: [0, 0, 1] }}>
              <ParticleSwarm />
            </Canvas>
          </div>

          {/* Cinematic Typography */}
          <motion.div
            className="relative z-10 text-center pointer-events-none"
            initial={{ scale: 0.9, opacity: 0, filter: 'blur(20px)' }}
            animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }}
            transition={{ duration: 2, delay: 0.5, ease: "easeOut" }}
          >
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-display font-bold text-white tracking-widest uppercase text-glow">
              Kings <span className="text-gold">Garments</span>
            </h1>
            <motion.p 
              className="mt-6 text-gold/80 text-xs md:text-sm tracking-[0.4em] font-sans uppercase font-semibold"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.5, delay: 1.8, ease: "easeOut" }}
            >
              The Royal Collection
            </motion.p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
