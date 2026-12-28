import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useTheme } from "../../context/ThemeContext";
import adalajStepwell from "../../assets/AdalajStepwell1536x864.jpg";
import riverfront from "../../assets/AhmedabadRiverfront.jpg";
import bhadraFort from "../../assets/bhadrafort.jpg";
import kankariaLake from "../../assets/kankaria lake.jpg";
import lawGarden from "../../assets/LawGarden.png";
import sabarmatiAshram from "../../assets/SabarmatiAshramAhmedabad.webp";

const HERO_SLIDES = [
  { src: lawGarden, alt: "Law Garden Ahmedabad" },
  { src: riverfront, alt: "Sabarmati Riverfront Ahmedabad" },
  { src: adalajStepwell, alt: "Adalaj Stepwell near Ahmedabad" },
];

const PLACES = [
  { name: "Sabarmati Ashram", image: sabarmatiAshram, description: "Historic residence of Mahatma Gandhi along the Sabarmati River." },
  { name: "Adalaj Stepwell", image: adalajStepwell, description: "Intricately carved 15th-century Indo-Islamic architectural landmark." },
  { name: "Kankaria Lake", image: kankariaLake, description: "Popular recreational lakefront with parks, promenade, and attractions." },
  { name: "Bhadra Fort", image: bhadraFort, description: "Historic walled fort built in 1411 at the heart of Old Ahmedabad." },
  { name: "Sabarmati Riverfront", image: riverfront, description: "Modern waterfront promenade connecting east and west Ahmedabad." },
  { name: "Law Garden", image: lawGarden, description: "Well-known cultural park famous for its evening market and street food." },
];

export default function Information() {
  const theme = useTheme();
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    let timer = null;
    const start = () => {
      if (timer !== null) return;
      timer = setInterval(() => {
        setSlide((prev) => (prev + 1) % HERO_SLIDES.length);
      }, 4500);
    };
    const stop = () => {
      if (timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    };
    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const currentSlide = HERO_SLIDES[slide];

  return (
    <div style={{ background: theme.bg, color: theme.text }} className="w-full">
      {/* Hero Section */}
      <section className="relative h-[70vh] min-h-[420px] flex items-center justify-center text-center px-6 overflow-hidden isolate">
        <motion.img
          key={currentSlide.alt}
          src={currentSlide.src}
          alt={currentSlide.alt}
          initial={{ opacity: 0.2 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
          className="absolute inset-0 w-full h-full object-cover z-0"
        />
        <div
          className="absolute inset-0 z-[1]"
          style={{
            background: theme.isDark
              ? "linear-gradient(to bottom, rgba(5,5,8,0.55), rgba(5,5,8,0.8))"
              : "linear-gradient(to bottom, rgba(255,255,255,0.45), rgba(255,255,255,0.85))",
          }}
          aria-hidden="true"
        />
        <div className="relative z-[2] max-w-3xl space-y-4">
          <motion.h1
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.7 }}
            style={{ fontFamily: "'Playfair Display', serif", color: theme.text }}
            className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight"
          >
            Discover Ahmedabad
          </motion.h1>
          <motion.p
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            style={{ color: theme.red }}
            className="text-base sm:text-xl font-semibold tracking-widest uppercase"
          >
            Connecting You Since 1947
          </motion.p>
        </div>
      </section>

      {/* Places Section */}
      <section className="py-16 md:py-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <motion.h2
            initial={{ y: 20, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            style={{ fontFamily: "'Playfair Display', serif", color: theme.text }}
            className="text-3xl sm:text-5xl font-black text-center mb-12"
          >
            Top Attractions
          </motion.h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {PLACES.map((place, idx) => (
              <motion.article
                key={place.name}
                initial={{ y: 24, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: idx * 0.06 }}
                style={{
                  background: theme.bg2,
                  border: `1px solid ${theme.border}`,
                  boxShadow: theme.shadow,
                }}
                className="group rounded-2xl overflow-hidden hover:-translate-y-1.5 hover:border-red-500 transition-all duration-300"
              >
                <div className="overflow-hidden h-52">
                  <img
                    src={place.image}
                    alt={place.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-6 space-y-2">
                  <h3
                    style={{ fontFamily: "'Playfair Display', serif", color: theme.text }}
                    className="text-lg font-bold"
                  >
                    {place.name}
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: theme.textMuted }}>
                    {place.description}
                  </p>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
