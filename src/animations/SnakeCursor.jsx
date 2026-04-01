import React, { useEffect, useRef } from 'react';

export default function SnakeCursor() {
  const numSegments = 12;
  const segmentsRef = useRef([]);
  const mouse = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const rafId = useRef(null);

  useEffect(() => {
    // Hide default cursor
    document.body.classList.add('has-custom-cursor');

    const handleMouseMove = (e) => {
      mouse.current.x = e.clientX;
      mouse.current.y = e.clientY;
    };

    window.addEventListener('mousemove', handleMouseMove);

    const render = () => {
      let x = mouse.current.x;
      let y = mouse.current.y;

      segmentsRef.current.forEach((seg, index) => {
        if (!seg) return;

        // Easing interpolation for trailing effect
        seg.x += (x - seg.x) * (0.3 - index * 0.015);
        seg.y += (y - seg.y) * (0.3 - index * 0.015);

        seg.el.style.left = `${seg.x}px`;
        seg.el.style.top = `${seg.y}px`;

        // Next segment follows this segment
        x = seg.x;
        y = seg.y;
      });

      rafId.current = requestAnimationFrame(render);
    };

    // Initialize positions
    segmentsRef.current.forEach((seg) => {
      if (seg) {
        seg.x = mouse.current.x;
        seg.y = mouse.current.y;
      }
    });

    rafId.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (rafId.current) cancelAnimationFrame(rafId.current);
      document.body.classList.remove('has-custom-cursor');
    };
  }, []);

  return (
    <>
      {Array.from({ length: numSegments }).map((_, i) => (
        <div
          key={i}
          className="snake-segment bg-gold"
          ref={(el) => {
            if (el && !segmentsRef.current[i]) {
              segmentsRef.current[i] = { el, x: mouse.current.x, y: mouse.current.y };
            } else if (el) {
              segmentsRef.current[i].el = el;
            }
          }}
          style={{
            width: `${24 - i * 1.5}px`,
            height: `${24 - i * 1.5}px`,
            opacity: 1 - i * 0.06,
          }}
        />
      ))}
    </>
  );
}
