import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { useTheme as useAppTheme } from "../../context/ThemeContext";
import { useAppData } from "../../context/AppDataContext";
import { useNavigate } from "react-router-dom";
import heroVideo from "../../assets/Cinematic_AMTS_Bus_Hero_Video.mp4";
import gallery1 from "../../assets/AHMEDABADAMTSBUS 1.jpg";
import gallery2 from "../../assets/amts 6.png";
import gallery3 from "../../assets/amts photo.jpg";
import gallery4 from "../../assets/amtsbus.jpg.png";
import gallery5 from "../../assets/AhmedabadAMTSBus.JPG";
import {
  motion,
  useInView,
  useMotionValue,
  useSpring,
  useTransform,
  AnimatePresence,
} from "framer-motion";
import {
  FaBus,
  FaMapLocationDot,
  FaTicket,
  FaClock,
  FaIdCard,
  FaRoute,
  FaMagnifyingGlass,
  FaChevronLeft,
  FaChevronRight,
  FaStar,
  FaXmark,
  FaComments,
  FaPaperPlane,
  FaArrowRight,
  FaLocationDot,
  FaShield,
  FaLeaf,
  FaCircleCheck,
  FaVolumeXmark,
  FaVolumeHigh,
  FaPlay,
  FaPause,
} from "react-icons/fa6";

/* ─────────────────────────────────────────────────
   ALL ASSET PATHS — from /src/assets/ folder
   Change these if your folder structure differs
───────────────────────────────────────────────── */
const ASSETS = {
  heroVideo,
  gallery1,
  gallery2,
  gallery3,
  gallery4,
  gallery5,
};

/* ─────────────────────────────────────────────────
   THEME BRIDGE (uses global ThemeContext)
───────────────────────────────────────────────── */
const useTheme = () => ({ dark: useAppTheme().isDark });

/* ─────────────────────────────────────────────────
   FRAMER MOTION VARIANTS
───────────────────────────────────────────────── */
const fadeUp = {
  hidden: { opacity: 0, y: 44 },
  show: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1], delay: i * 0.1 },
  }),
};
const scaleIn = {
  hidden: { opacity: 0, scale: 0.86 },
  show: (i = 0) => ({
    opacity: 1, scale: 1,
    transition: { duration: 0.6, ease: [0.34, 1.46, 0.64, 1], delay: i * 0.07 },
  }),
};

/* ─────────────────────────────────────────────────
   SPRING ANIMATED NUMBER
───────────────────────────────────────────────── */
const AnimatedNumber = ({ target, suffix = "" }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const mv = useMotionValue(0);
  const spring = useSpring(mv, { stiffness: 55, damping: 18, mass: 1 });
  const display = useTransform(spring, (v) => `${Math.floor(v)}${suffix}`);
  useEffect(() => { if (inView) mv.set(target); }, [inView, target, mv]);
  return <span ref={ref}><motion.span>{display}</motion.span></span>;
};

/* ─────────────────────────────────────────────────
   HERO — fullscreen cinematic video
───────────────────────────────────────────────── */
const Hero = () => {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !muted;
      setMuted((m) => !m);
    }
  };
  const togglePlay = () => {
    if (!videoRef.current) return;
    if (paused) { videoRef.current.play(); setPaused(false); }
    else        { videoRef.current.pause(); setPaused(true); }
  };

  return (
    <section className="relative h-screen min-h-[600px] flex items-center justify-center overflow-hidden bg-black">

      {/* ── CINEMATIC VIDEO BACKGROUND ── */}
      <video
        ref={videoRef}
        src={ASSETS.heroVideo}
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        aria-label="AMTS city bus showcase video"
        className="absolute inset-0 w-full h-full object-cover opacity-55"
        style={{ filter: "saturate(1.1) contrast(1.05)" }}
      />

      {/* Gradient overlays for depth */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/30 to-black/90" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/40" />

      {/* Subtle animated red bloom */}
      <motion.div
        animate={{ scale: [1, 1.18, 1], opacity: [0.08, 0.18, 0.08] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[900px] h-[400px] bg-red-600 rounded-full blur-[180px] pointer-events-none"
      />

      {/* Fine dot grid */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.025]"
        style={{ backgroundImage: "radial-gradient(circle, rgba(255,255,255,1) 1px, transparent 1px)", backgroundSize: "38px 38px" }} />

      {/* ── HERO CONTENT ── */}
      <div className="relative z-10 text-center max-w-5xl mx-auto px-6">

        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="inline-flex items-center gap-2.5 bg-red-500/[0.12] border border-red-500/30 text-red-400 text-[11px] font-bold tracking-[0.22em] uppercase px-5 py-2 rounded-full mb-7">
            <motion.span
              animate={{ opacity: [1, 0.2, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-1.5 h-1.5 bg-red-400 rounded-full flex-shrink-0"
            />
            Ahmedabad Municipal Transport Service
          </span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 70 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.05, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="text-[clamp(2.6rem,7.5vw,5.8rem)] font-black leading-[0.93] tracking-tighter text-white mb-5"
        >
          Ahmedabad&apos;s
          <br />
          <span className="relative inline-block mt-1">
            <span className="bg-gradient-to-r from-red-400 via-red-500 to-orange-400 bg-clip-text text-transparent">
              Official Bus Network
            </span>
            {/* glow */}
            <span className="absolute inset-0 bg-gradient-to-r from-red-600/25 to-orange-500/20 blur-3xl -z-10 rounded-full" />
          </span>
        </motion.h1>

        {/* Sub */}
        <motion.p
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.66, ease: [0.22, 1, 0.36, 1] }}
          className="text-gray-300/90 text-base md:text-lg max-w-lg mx-auto leading-relaxed mb-11 font-light tracking-wide"
        >
          Govt. &amp; Private Partnership &nbsp;·&nbsp; 250+ Routes &nbsp;·&nbsp; 10 Lakh+ Daily Passengers
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.88, ease: "easeOut" }}
          className="flex flex-wrap justify-center gap-4"
        >
          <motion.button
            whileHover={{ scale: 1.06, boxShadow: "0 24px 70px rgba(220,38,38,0.45)" }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate("/ticket-booking")}
            className="group flex items-center gap-2.5 px-9 py-4 bg-gradient-to-r from-red-600 to-red-500 rounded-full font-bold text-white text-sm tracking-wide shadow-2xl shadow-red-700/35"
          >
            Book a Ticket
            <FaArrowRight className="text-xs group-hover:translate-x-1 transition-transform" />
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
            onClick={() => navigate("/live-tracking")}
            className="px-9 py-4 border border-white/20 text-white rounded-full font-semibold text-sm hover:bg-white/10 hover:border-white/35 transition-all backdrop-blur-sm"
          >
            Live Tracking
          </motion.button>
        </motion.div>
      </div>

      {/* ── VIDEO CONTROLS ── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.2, duration: 1 }}
        className="absolute bottom-8 right-8 flex items-center gap-2 z-20"
      >
        <button
          onClick={togglePlay}
          className="w-9 h-9 rounded-full bg-black/40 border border-white/15 flex items-center justify-center text-white/70 hover:text-white hover:bg-black/60 transition-all backdrop-blur-sm"
          aria-label={paused ? "Play video" : "Pause video"}
        >
          {paused ? <FaPlay className="text-xs ml-0.5" /> : <FaPause className="text-xs" />}
        </button>
        <button
          onClick={toggleMute}
          className="w-9 h-9 rounded-full bg-black/40 border border-white/15 flex items-center justify-center text-white/70 hover:text-white hover:bg-black/60 transition-all backdrop-blur-sm"
          aria-label={muted ? "Unmute video" : "Mute video"}
        >
          {muted ? <FaVolumeXmark className="text-xs" /> : <FaVolumeHigh className="text-xs" />}
        </button>
      </motion.div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2, duration: 1 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none"
      >
        <span className="text-[9px] text-white/30 tracking-[0.3em] uppercase">Scroll</span>
        <motion.div
          animate={{ scaleY: [1, 0.3, 1], opacity: [0.35, 0.75, 0.35] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="w-px h-10 bg-gradient-to-b from-white/40 to-transparent origin-top"
        />
      </motion.div>
    </section>
  );
};

/* ─────────────────────────────────────────────────
   STATS
───────────────────────────────────────────────── */
const StatsSection = () => {
  const { dark } = useTheme();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });

  const stats = [
    { value: 250,  suffix: "+",      label: "Routes",           sub: "City-wide coverage",     icon: FaRoute      },
    { value: 1200, suffix: "+",      label: "Buses",            sub: "Active fleet",            icon: FaBus        },
    { value: 10,   suffix: " Lakh+", label: "Daily Passengers", sub: "Trust AMTS every day",   icon: FaLocationDot},
  ];

  return (
    <section ref={ref} className={`py-20 transition-colors duration-300 ${dark ? "bg-[#0a0a0a]" : "bg-gray-100"}`}>
      <div className={`max-w-6xl mx-auto px-6 grid md:grid-cols-3 gap-px rounded-2xl overflow-hidden border ${
        dark ? "bg-white/[0.04] border-white/[0.04]" : "bg-black/[0.04] border-black/[0.04]"
      }`}>
        {stats.map((s, i) => (
          <motion.div
            key={i}
            variants={fadeUp}
            initial="hidden"
            animate={inView ? "show" : "hidden"}
            custom={i}
            className={`relative text-center py-14 px-10 group overflow-hidden ${dark ? "bg-[#0d0d0d]" : "bg-white"}`}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-red-600/0 to-red-600/0 group-hover:from-red-600/[0.06] transition-all duration-700 pointer-events-none" />
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-5 transition-transform group-hover:scale-110 duration-300 ${dark ? "bg-red-500/10" : "bg-red-50"}`}>
              <s.icon className="text-red-500 text-xl" />
            </div>
            <p className={`text-5xl font-black tabular-nums mb-2 ${dark ? "text-white" : "text-gray-900"}`}>
              {inView ? <AnimatedNumber target={s.value} suffix={s.suffix} /> : `0${s.suffix}`}
            </p>
            <p className={`text-sm font-bold mb-1 ${dark ? "text-white/75" : "text-gray-700"}`}>{s.label}</p>
            <p className={`text-xs ${dark ? "text-gray-600" : "text-gray-400"}`}>{s.sub}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

/* ─────────────────────────────────────────────────
   TRUST STRIP
───────────────────────────────────────────────── */
const TrustStrip = () => {
  const { dark } = useTheme();
  const items = [
    { icon: FaShield,      label: "Safe & Secure",      desc: "CCTV monitored fleet"     },
    { icon: FaLeaf,        label: "Eco-Friendly",        desc: "CNG & Electric buses"     },
    { icon: FaCircleCheck, label: "On-time Service",     desc: "GPS tracked schedule"     },
    { icon: FaLocationDot, label: "City-Wide Coverage",  desc: "All 250+ routes covered"  },
  ];
  return (
    <section className={`py-11 border-y ${dark ? "bg-[#080808] border-white/[0.04]" : "bg-white border-black/[0.05]"}`}>
      <div className="max-w-6xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
        {items.map((f, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: i * 0.08 }}
            className="flex items-center gap-3"
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${dark ? "bg-red-500/10" : "bg-red-50"}`}>
              <f.icon className="text-red-500" />
            </div>
            <div>
              <p className={`text-sm font-bold leading-tight ${dark ? "text-white" : "text-gray-800"}`}>{f.label}</p>
              <p className={`text-xs mt-0.5 ${dark ? "text-gray-600" : "text-gray-400"}`}>{f.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

/* ─────────────────────────────────────────────────
   ROUTE SEARCH
───────────────────────────────────────────────── */
const RouteSearch = () => {
  const { dark } = useTheme();
  const { routes } = useAppData();
  const navigate = useNavigate();
  const [from, setFrom] = useState("");
  const [to,   setTo  ] = useState("");
  const [results, setResults] = useState(null);

  const handleSwap = () => { setFrom(to); setTo(from); setResults(null); };

  const handleSearch = useCallback(() => {
    const qFrom = from.trim().toLowerCase();
    const qTo = to.trim().toLowerCase();
    if (!qFrom || !qTo) return;

    const matches = routes.filter((r) => {
      const stopList = r.stations && r.stations.length >= 2
        ? r.stations.map((s) => (s.name || "").toLowerCase())
        : [(r.from || "").toLowerCase(), (r.to || "").toLowerCase()];

      const fromIdx = stopList.findIndex((name) => name.includes(qFrom));
      if (fromIdx === -1) return false;
      const toIdx = stopList.findIndex((name, idx) => idx > fromIdx && name.includes(qTo));
      return toIdx !== -1;
    });

    setResults(matches);
  }, [from, to, routes]);

  const inputCls = `flex-1 px-5 py-3 rounded-xl text-sm outline-none transition-all ${
    dark ? "bg-white/5 border border-white/[0.06] focus:border-red-500/60 text-white placeholder-gray-500"
         : "bg-white border border-black/[0.08] focus:border-red-400 text-gray-800 placeholder-gray-400"
  }`;

  return (
    <section className={`py-24 px-6 transition-colors duration-300 ${dark ? "bg-[#060606]" : "bg-white"}`}>
      <div className="max-w-3xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-12"
        >
          <span className="text-[11px] font-bold tracking-[0.22em] uppercase text-red-500">Plan Your Journey</span>
          <h2 className={`text-3xl md:text-4xl font-black mt-3 tracking-tight ${dark ? "text-white" : "text-gray-900"}`}>
            Find Your Route
          </h2>
          <p className={`mt-3 text-sm ${dark ? "text-gray-400" : "text-gray-500"}`}>
            Enter origin &amp; destination to discover matching AMTS connections in travel order
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <div className={`rounded-2xl p-3 border flex flex-col sm:flex-row gap-2 ${dark ? "bg-[#111] border-white/[0.07]" : "bg-gray-50 border-black/[0.08]"}`}>
            <label htmlFor="home-route-from" className="sr-only">Origin station</label>
            <input id="home-route-from" type="text" placeholder="From (e.g. Central)" value={from}
              onChange={(e) => setFrom(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className={inputCls} />

            <motion.button type="button" whileTap={{ rotate: 180 }} transition={{ duration: 0.32 }}
              onClick={handleSwap}
              aria-label="Swap origin and destination"
              className={`self-center w-9 h-9 rounded-full flex items-center justify-center border text-base flex-shrink-0 hover:border-red-500 hover:text-red-400 transition-colors cursor-pointer ${dark ? "border-white/10 text-gray-400" : "border-black/10 text-gray-500"}`}>
              ⇄
            </motion.button>

            <label htmlFor="home-route-to" className="sr-only">Destination station</label>
            <input id="home-route-to" type="text" placeholder="To (e.g. SVPI Airport)" value={to}
              onChange={(e) => setTo(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className={inputCls} />

            <motion.button type="button" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={handleSearch}
              disabled={!from.trim() || !to.trim()}
              className="bg-red-600 hover:bg-red-500 disabled:opacity-50 px-6 py-3 rounded-xl font-bold text-white text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer">
              <FaMagnifyingGlass aria-hidden="true" />
              Search
            </motion.button>
          </div>

          <AnimatePresence mode="wait">
            {results && results.length > 0 && (
              <motion.div
                key="found"
                initial={{ opacity: 0, y: 18, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="mt-5 space-y-4"
              >
                {results.map((match) => (
                  <div
                    key={String(match.id)}
                    className={`rounded-2xl p-6 border ${dark ? "bg-[#111] border-red-500/[0.18]" : "bg-red-50 border-red-200"}`}
                  >
                    <div className="flex items-start justify-between gap-4 mb-5">
                      <div>
                        <p className="text-red-500 font-black text-xl">Route {match.code}: {match.title}</p>
                        <p className={`text-xs mt-0.5 ${dark ? "text-gray-400" : "text-gray-500"}`}>{match.frequency || match.type}</p>
                      </div>
                      <motion.button type="button" whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.95 }}
                        onClick={() => navigate("/ticket-booking", { state: { routeId: match.id } })}
                        className="bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-4 py-2 rounded-full flex items-center gap-1.5 transition-colors cursor-pointer flex-shrink-0">
                        Book Now <FaArrowRight className="text-[10px]" aria-hidden="true" />
                      </motion.button>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { label: "Schedule", val: match.duration || "See timetable" },
                        { label: "Fare", val: `₹${match.fare}` },
                        { label: "Stops", val: `${match.stations?.length || 2}` },
                      ].map((d) => (
                        <div key={d.label} className={`rounded-xl p-3.5 text-center ${dark ? "bg-white/5" : "bg-white"}`}>
                          <p className={`text-[10px] uppercase tracking-wider mb-1.5 ${dark ? "text-gray-400" : "text-gray-500"}`}>{d.label}</p>
                          <p className={`font-black text-sm ${dark ? "text-white" : "text-gray-800"}`}>{d.val}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
            {results && results.length === 0 && (
              <motion.div key="nf"
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className={`mt-5 rounded-2xl p-5 text-center border text-sm ${dark ? "bg-[#111] border-white/5 text-gray-400" : "bg-gray-50 border-black/5 text-gray-500"}`}>
                No direct route found in that direction. Explore the{" "}
                <button type="button" onClick={() => navigate("/bus-routes")} className="text-red-500 hover:underline font-semibold cursor-pointer">Bus Routes</button>{" "}
                page for alternatives.
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
};

/* ─────────────────────────────────────────────────
   PHOTO SHOWCASE — asymmetric editorial layout
   Uses all 5 uploaded real images
───────────────────────────────────────────────── */
const PhotoShowcase = () => {
  const { dark } = useTheme();

  return (
    <section className={`py-24 px-6 transition-colors duration-300 ${dark ? "bg-[#0a0a0a]" : "bg-gray-50"}`}>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
        className="text-center mb-14"
      >
        <span className="text-[11px] font-bold tracking-[0.22em] uppercase text-red-500">Our Fleet</span>
        <h2 className={`text-3xl md:text-4xl font-black mt-3 tracking-tight ${dark ? "text-white" : "text-gray-900"}`}>
          The AMTS Fleet in Action
        </h2>
        <p className={`mt-3 text-sm max-w-sm mx-auto ${dark ? "text-gray-500" : "text-gray-400"}`}>
          From classic city routes to brand-new double-deckers
        </p>
      </motion.div>

      <div className="max-w-7xl mx-auto">
        {/* Row 1: big left + tall right */}
        <div className="grid md:grid-cols-3 gap-4 mb-4">

          {/* LARGE MAIN — modern AMTS bus on wide road */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="md:col-span-2 group relative overflow-hidden rounded-2xl bg-[#111]"
            style={{ aspectRatio: "16/9" }}
          >
            <img src={ASSETS.gallery2} alt="AMTS double-decker bus on Ahmedabad road" loading="lazy" decoding="async"
              className="w-full h-full object-cover transition-all duration-700 group-hover:scale-[1.04] group-hover:brightness-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5">
              <span className="bg-red-600/90 backdrop-blur-sm text-white text-xs font-bold px-3 py-1.5 rounded-full">Modern Fleet</span>
            </div>
          </motion.div>

          {/* TATA Route 151 bus */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="group relative overflow-hidden rounded-2xl bg-[#111]"
            style={{ aspectRatio: "4/5" }}
          >
            <img src={ASSETS.gallery4} alt="AMTS TATA bus Route 151" loading="lazy" decoding="async"
              className="w-full h-full object-cover transition-all duration-700 group-hover:scale-[1.05] group-hover:brightness-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5">
              <span className="bg-red-600/90 backdrop-blur-sm text-white text-xs font-bold px-3 py-1.5 rounded-full">Route 151</span>
            </div>
          </motion.div>
        </div>

        {/* Row 2: three equal */}
        <div className="grid md:grid-cols-3 gap-4">

          {/* Classic depot buses */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65, delay: 0.05 }}
            className="group relative overflow-hidden rounded-2xl bg-[#111]"
            style={{ aspectRatio: "4/3" }}
          >
            <img src={ASSETS.gallery1} alt="AMTS buses at Ahmedabad depot" loading="lazy" decoding="async"
              className="w-full h-full object-cover transition-all duration-700 group-hover:scale-[1.05] group-hover:brightness-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5">
              <span className="bg-black/60 backdrop-blur-sm text-white text-xs font-bold px-3 py-1.5 rounded-full">Bus Depot</span>
            </div>
          </motion.div>

          {/* City street service */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65, delay: 0.12 }}
            className="group relative overflow-hidden rounded-2xl bg-[#111]"
            style={{ aspectRatio: "4/3" }}
          >
            <img src={ASSETS.gallery3} alt="AMTS bus operating on Ahmedabad city road" loading="lazy" decoding="async"
              className="w-full h-full object-cover transition-all duration-700 group-hover:scale-[1.05] group-hover:brightness-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5">
              <span className="bg-red-600/90 backdrop-blur-sm text-white text-xs font-bold px-3 py-1.5 rounded-full">City Service</span>
            </div>
          </motion.div>

          {/* Crew pride */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65, delay: 0.18 }}
            className="group relative overflow-hidden rounded-2xl bg-[#111]"
            style={{ aspectRatio: "4/3" }}
          >
            <img src={ASSETS.gallery5} alt="AMTS crew members" loading="lazy" decoding="async"
              className="w-full h-full object-cover object-top transition-all duration-700 group-hover:scale-[1.05] group-hover:brightness-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5">
              <span className="bg-black/60 backdrop-blur-sm text-white text-xs font-bold px-3 py-1.5 rounded-full">Our Crew</span>
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
};

/* ─────────────────────────────────────────────────
   SERVICES — 3D tilt cards
───────────────────────────────────────────────── */
const ServiceCard = ({ s, i }) => {
  const navigate = useNavigate();
  const { dark } = useTheme();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useTransform(y, [-60, 60], [6, -6]);
  const rotateY = useTransform(x, [-80, 80], [-6, 6]);
  const handleMouseMove = (e) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    x.set(e.clientX - r.left - r.width  / 2);
    y.set(e.clientY - r.top  - r.height / 2);
  };
  const reset = () => { x.set(0); y.set(0); };

  return (
    <motion.button
      ref={ref}
      variants={scaleIn}
      initial="hidden"
      animate={inView ? "show" : "hidden"}
      custom={i}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={reset}
      onClick={() => navigate(s.path)}
      className={`group relative p-8 rounded-2xl border text-left w-full overflow-hidden transition-colors duration-300 cursor-pointer ${
        dark ? "bg-[#0f0f0f] border-white/[0.06] hover:border-red-500/[0.28]"
             : "bg-white border-black/[0.06] hover:border-red-200 shadow-sm hover:shadow-xl hover:shadow-red-100/25"
      }`}
    >
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl"
        style={{ background: "radial-gradient(ellipse at 30% 30%, rgba(239,68,68,0.07), transparent 68%)" }} />

      <div className={`relative w-12 h-12 rounded-xl flex items-center justify-center mb-6 transition-all duration-300 group-hover:scale-110 ${
        dark ? "bg-red-500/10 group-hover:bg-red-500/[0.18]" : "bg-red-50 group-hover:bg-red-100"
      }`}>
        <s.icon className="text-red-500 text-xl" />
      </div>

      <h3 className={`text-base font-black mb-2 tracking-tight ${dark ? "text-white" : "text-gray-900"}`}>{s.title}</h3>
      <p className={`text-sm leading-relaxed ${dark ? "text-gray-600" : "text-gray-400"}`}>{s.desc}</p>

      <div className="mt-6 flex items-center gap-1.5 text-red-500 text-xs font-bold opacity-0 group-hover:opacity-100 -translate-y-1 group-hover:translate-y-0 transition-all duration-300">
        Explore <FaArrowRight className="text-[10px]" />
      </div>
    </motion.button>
  );
};

const ServicesSection = () => {
  const { dark } = useTheme();
  const services = [
    { icon: FaTicket,         title: "Ticket Booking",   desc: "Book your seat online instantly. Pick route, date, passengers and pay via UPI or card.",         path: "/ticket-booking"   },
    { icon: FaMapLocationDot, title: "Live Tracking",    desc: "Watch your bus approach in real-time on the map. No more blind waits at the stop.",              path: "/live-tracking"    },
    { icon: FaRoute,          title: "Bus Routes",       desc: "Explore all 250+ routes covering every corner of Ahmedabad.",                                     path: "/bus-routes"       },
    { icon: FaClock,          title: "Time Table",       desc: "First bus to last bus — full departure & arrival schedules for every route.",                     path: "/time-table"       },
    { icon: FaIdCard,         title: "Apply Pass",       desc: "Get your monthly or yearly pass delivered to your door — fully online.",                          path: "/apply-pass"       },
    { icon: FaBus,            title: "Pass Verification", desc: "Check and verify digital bus pass validity instantly with QR code support.",                     path: "/pass-verification" },
  ];
  return (
    <section className={`py-28 px-6 transition-colors duration-300 ${dark ? "bg-[#080808]" : "bg-gray-50"}`}>
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-16"
        >
          <span className="text-[11px] font-bold tracking-[0.22em] uppercase text-red-500">What We Offer</span>
          <h2 className={`text-3xl md:text-5xl font-black mt-3 tracking-tighter ${dark ? "text-white" : "text-gray-900"}`}>
            Smart Digital Services
          </h2>
          <p className={`mt-4 max-w-sm mx-auto text-sm ${dark ? "text-gray-500" : "text-gray-400"}`}>
            Everything for a seamless bus journey — all in one place.
          </p>
        </motion.div>
        <div className="grid md:grid-cols-3 gap-4">
          {services.map((s, i) => <ServiceCard key={i} s={s} i={i} />)}
        </div>
      </div>
    </section>
  );
};

/* ─────────────────────────────────────────────────
   TESTIMONIALS
───────────────────────────────────────────────── */
const Testimonials = () => {
  const { dark } = useTheme();
  const [active, setActive] = useState(0);
  const touchX = useRef(null);

  const reviews = [
    { name: "Rajesh Patel",  stars: 5, text: "AMTS has completely transformed my daily commute. The AC buses on Route 152 are a game changer — cool, clean, and always on time!", location: "Maninagar", init: "R" },
    { name: "Priya Shah",    stars: 5, text: "The live tracking feature is incredible. I know exactly when my bus arrives and I've never missed one since. Brilliant initiative!", location: "Bopal",     init: "P" },
    { name: "Amit Desai",    stars: 4, text: "Monthly pass is fully online now. No more queues at the depot. Got my pass home in just 3 days — super smooth process.",              location: "Naroda",    init: "A" },
    { name: "Sunita Mehta",  stars: 5, text: "As a senior citizen, the concession pass was super simple to apply for. The helpline staff were courteous and very helpful.",       location: "Satellite", init: "S" },
    { name: "Karan Joshi",   stars: 4, text: "Booking tickets online saves me so much time every day. The QR scanning at entry is completely seamless and fast.",                  location: "Gota",      init: "K" },
  ];

  const prev = useCallback(() => setActive((a) => (a - 1 + reviews.length) % reviews.length), [reviews.length]);
  const next = useCallback(() => setActive((a) => (a + 1) % reviews.length), [reviews.length]);

  const visible = [
    reviews[(active - 1 + reviews.length) % reviews.length],
    reviews[active],
    reviews[(active + 1) % reviews.length],
  ];

  return (
    <section className={`py-28 px-6 overflow-hidden ${dark ? "bg-[#060606]" : "bg-white"}`}>
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
        className="text-center mb-16"
      >
        <span className="text-[11px] font-bold tracking-[0.22em] uppercase text-red-500">Passenger Stories</span>
        <h2 className={`text-3xl md:text-4xl font-black mt-3 tracking-tight ${dark ? "text-white" : "text-gray-900"}`}>
          What Commuters Say
        </h2>
      </motion.div>

      <div className="max-w-6xl mx-auto">
        {/* Desktop 3-card */}
        <div className="hidden md:grid grid-cols-3 gap-5">
          {visible.map((r, i) => (
            <motion.div
              key={r.name}
              onClick={() => { if (i === 0) prev(); if (i === 2) next(); }}
              animate={{ scale: i === 1 ? 1.04 : 0.96, opacity: i === 1 ? 1 : 0.48 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className={`rounded-2xl p-8 border cursor-pointer select-none transition-colors ${
                i === 1
                  ? dark ? "bg-[#161616] border-red-500/30 shadow-2xl shadow-red-500/[0.08]" : "bg-white border-red-200 shadow-2xl"
                  : dark ? "bg-[#0d0d0d] border-white/[0.05]" : "bg-white border-black/5"
              }`}
            >
              <div className="flex gap-1 mb-5">
                {[...Array(5)].map((_, j) => <FaStar key={j} className={`text-xs ${j < r.stars ? "text-yellow-400" : "text-gray-700"}`} />)}
              </div>
              <p className={`leading-relaxed mb-6 text-sm ${dark ? "text-gray-400" : "text-gray-600"}`}>&ldquo;{r.text}&rdquo;</p>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center text-white font-black text-sm flex-shrink-0">{r.init}</div>
                <div>
                  <p className={`font-bold text-sm ${dark ? "text-white" : "text-gray-800"}`}>{r.name}</p>
                  <p className={`text-xs ${dark ? "text-gray-600" : "text-gray-400"}`}>{r.location}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Mobile */}
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, x: 44 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -44 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const diff = touchX.current - e.changedTouches[0].clientX;
              if (Math.abs(diff) > 40) diff > 0 ? next() : prev();
              touchX.current = null;
            }}
            className={`md:hidden rounded-2xl p-8 border ${dark ? "bg-[#111] border-white/7" : "bg-white border-black/5 shadow-lg"}`}
          >
            <div className="flex gap-1 mb-5">{[...Array(5)].map((_, j) => <FaStar key={j} className={`text-xs ${j < reviews[active].stars ? "text-yellow-400" : "text-gray-700"}`} />)}</div>
            <p className={`leading-relaxed mb-6 ${dark ? "text-gray-400" : "text-gray-600"}`}>&ldquo;{reviews[active].text}&rdquo;</p>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center text-white font-black">{reviews[active].init}</div>
              <div>
                <p className={`font-bold ${dark ? "text-white" : "text-gray-800"}`}>{reviews[active].name}</p>
                <p className={`text-sm ${dark ? "text-gray-600" : "text-gray-400"}`}>{reviews[active].location}</p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Nav */}
        <div className="flex items-center justify-center gap-5 mt-10">
          <motion.button type="button" whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.88 }} onClick={prev} aria-label="Previous testimonial"
            className={`w-11 h-11 rounded-full flex items-center justify-center border transition-colors hover:border-red-500 hover:text-red-400 cursor-pointer ${dark ? "border-white/10 text-gray-400" : "border-black/10 text-gray-500"}`}>
            <FaChevronLeft className="text-sm" aria-hidden="true" />
          </motion.button>
          <div className="flex gap-2 items-center">
            {reviews.map((rev, i) => (
              <motion.button key={rev.name} type="button" onClick={() => setActive(i)} aria-label={`Show testimonial ${i + 1} from ${rev.name}`}
                animate={{ width: i === active ? 28 : 8, backgroundColor: i === active ? "#ef4444" : dark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.11)" }}
                transition={{ duration: 0.3 }}
                className="h-2 rounded-full cursor-pointer" />
            ))}
          </div>
          <motion.button type="button" whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.88 }} onClick={next} aria-label="Next testimonial"
            className={`w-11 h-11 rounded-full flex items-center justify-center border transition-colors hover:border-red-500 hover:text-red-400 cursor-pointer ${dark ? "border-white/10 text-gray-400" : "border-black/10 text-gray-500"}`}>
            <FaChevronRight className="text-sm" aria-hidden="true" />
          </motion.button>
        </div>
      </div>
    </section>
  );
};

/* ─────────────────────────────────────────────────
   CHATBOT
───────────────────────────────────────────────── */
const BOT_REPLIES = {
  ticket:  "Book tickets via the 'Book Ticket' button. Choose route, date, passengers and pay via UPI or card. 🎫",
  track:   "Visit Live Tracking to see real-time GPS positions of all active buses. 📍",
  pass:    "Apply for a pass under 'Apply Pass'. Upload ID, fill details, pay online — delivered in 3–5 days. 🪪",
  route:   "Browse all 250+ routes in the Bus Routes section, or use Route Search above. 🗺️",
  time:    "Full timetables for every route are in the Time Table section. 🕐",
  fare:    "Fares start at ₹5 (up to ₹30 city slab). Route Search & Timetable show exact fares. 💰",
  help:    "I can help with: 🎫 Tickets · 📍 Tracking · 🪪 Bus Pass · 🗺️ Routes · ⏰ Timetables · 💰 Fares",
  hi:      "Hello! 😊 How can I assist your AMTS journey today?",
  hello:   "Hello! 😊 How can I assist your AMTS journey today?",
  default: "Try asking about: tickets, tracking, bus pass, routes, fare, or timetable.",
};

const ChatBot = () => {
  const { dark } = useTheme();
  const [open,    setOpen   ] = useState(false);
  const [msgs,    setMsgs   ] = useState([{ from: "bot", text: "Hi! 👋 I'm your AMTS assistant. Ask me anything about tickets, tracking, passes, or routes!" }]);
  const [input,   setInput  ] = useState("");
  const [typing,  setTyping ] = useState(false);
  const bottomRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [msgs, typing]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const send = useCallback((text) => {
    const t = (text || input).trim();
    if (!t) return;
    const key = Object.keys(BOT_REPLIES).find((k) => t.toLowerCase().includes(k)) || "default";
    setMsgs((p) => [...p, { from: "user", text: t }]);
    setInput("");
    setTyping(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setTyping(false);
      setMsgs((p) => [...p, { from: "bot", text: BOT_REPLIES[key] }]);
    }, 650);
  }, [input]);

  const chips = ["Ticket", "Track Bus", "Bus Pass", "Routes", "Fare", "Timetable"];

  return (
    <>
      <motion.div className="fixed bottom-6 right-6 z-50" whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.93 }}>
        {!open && <motion.span animate={{ scale: [1, 1.7, 1], opacity: [0.28, 0, 0.28] }} transition={{ duration: 2.6, repeat: Infinity }} className="absolute inset-0 bg-red-500 rounded-full" />}
        <button onClick={() => setOpen((o) => !o)} aria-label="Toggle chat"
          className="relative bg-gradient-to-br from-red-500 to-red-700 w-14 h-14 rounded-full flex items-center justify-center shadow-2xl shadow-red-700/45">
          <AnimatePresence mode="wait">
            <motion.span key={open ? "x" : "c"}
              initial={{ rotate: -90, opacity: 0, scale: 0.5 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ rotate: 90, opacity: 0, scale: 0.5 }}
              transition={{ duration: 0.2 }}>
              {open ? <FaXmark className="text-xl text-white" /> : <FaComments className="text-xl text-white" />}
            </motion.span>
          </AnimatePresence>
        </button>
      </motion.div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 22, scale: 0.91 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.93 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={`fixed bottom-24 right-6 z-50 w-[min(340px,calc(100vw-3rem))] rounded-2xl shadow-2xl overflow-hidden flex flex-col border ${
              dark ? "bg-[#0f0f0f] border-white/[0.07] shadow-black/70" : "bg-white border-black/[0.07]"
            }`}
            style={{ maxHeight: 500 }}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-red-800 via-red-600 to-red-500 px-5 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-white/15 rounded-full flex items-center justify-center">
                    <FaBus className="text-white text-sm" />
                  </div>
                  <div>
                    <p className="font-black text-white text-sm">AMTS Help Bot</p>
                    <p className="text-[11px] text-red-100 flex items-center gap-1.5">
                      <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.6, repeat: Infinity }}
                        className="w-1.5 h-1.5 bg-green-400 rounded-full inline-block" />
                      Always ready
                    </p>
                  </div>
                </div>
                <button onClick={() => setOpen(false)} className="text-white/55 hover:text-white transition-colors"><FaXmark className="text-sm" /></button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ maxHeight: 260 }}>
              <AnimatePresence initial={false}>
                {msgs.map((m, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 10, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.24 }}
                    className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`px-4 py-2.5 rounded-2xl text-sm max-w-[85%] leading-relaxed ${
                      m.from === "user"
                        ? "bg-gradient-to-br from-red-600 to-red-700 text-white rounded-br-sm"
                        : dark ? "bg-white/[0.07] text-gray-300 rounded-bl-sm" : "bg-gray-100 text-gray-700 rounded-bl-sm"
                    }`}>{m.text}</div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {typing && (
                <div className="flex justify-start">
                  <div className={`px-4 py-3 rounded-2xl rounded-bl-sm flex gap-1.5 items-center ${dark ? "bg-white/[0.07]" : "bg-gray-100"}`}>
                    {[0,1,2].map((i) => (
                      <motion.span key={i} animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.12 }}
                        className="w-2 h-2 rounded-full bg-gray-400 block" />
                    ))}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Chips */}
            <div className={`px-3 py-2.5 flex gap-2 overflow-x-auto border-t ${dark ? "border-white/5" : "border-black/5"}`} style={{ scrollbarWidth: "none" }}>
              {chips.map((c) => (
                <button key={c} onClick={() => send(c)}
                  className={`text-[11px] whitespace-nowrap px-3 py-1.5 rounded-full border transition-colors flex-shrink-0 ${
                    dark ? "border-white/10 text-gray-400 hover:border-red-500/[0.55] hover:text-red-400" : "border-black/10 text-gray-500 hover:border-red-400 hover:text-red-500"
                  }`}>{c}</button>
              ))}
            </div>

            {/* Input */}
            <div className={`p-3 border-t flex gap-2 ${dark ? "border-white/5" : "border-black/5"}`}>
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="Ask anything…"
                className={`flex-1 rounded-xl px-4 py-2.5 text-sm outline-none ${
                  dark ? "bg-white/5 border border-white/[0.07] focus:border-red-500/[0.55] text-white placeholder-gray-500"
                       : "bg-gray-50 border border-black/[0.07] focus:border-red-400 text-gray-800 placeholder-gray-400"
                }`} />
              <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={() => send()} disabled={!input.trim()} aria-label="Send message"
                className="bg-red-600 hover:bg-red-500 disabled:opacity-40 w-10 h-10 rounded-xl flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer">
                <FaPaperPlane className="text-white text-sm" aria-hidden="true" />
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

/* ─────────────────────────────────────────────────
   HOME CONTENT
───────────────────────────────────────────────── */
const HomeContent = () => {
  const navigate = useNavigate();
  const { dark } = useTheme();

  return (
    <div className={`overflow-hidden transition-colors duration-300 ${dark ? "bg-[#060606] text-white" : "bg-white text-gray-900"}`}>

      <Hero />
      <StatsSection />
      <TrustStrip />
      <RouteSearch />
      <ServicesSection />
      <PhotoShowcase />
      <Testimonials />

      {/* FINAL CTA */}
      <section className="py-28 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-red-950 via-red-800 to-red-600" />
        <motion.div
          animate={{ scale: [1, 1.35, 1], opacity: [0.12, 0.26, 0.12] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-red-400 rounded-full blur-[140px] pointer-events-none"
        />
        <div className="absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "26px 26px" }} />

        <div className="relative z-10 text-center text-white px-6 max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          >
            <h2 className="text-4xl md:text-6xl font-black mb-5 leading-[0.92] tracking-tighter">
              Travel Smart<br />
              <span className="text-red-200/90">Across Ahmedabad</span>
            </h2>
            <p className="mb-12 text-red-100/75 text-lg font-light max-w-md mx-auto leading-relaxed">
              Join lakhs of daily commuters who trust AMTS for safe, reliable city transport.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <motion.button whileHover={{ scale: 1.06, boxShadow: "0 20px 60px rgba(0,0,0,0.35)" }} whileTap={{ scale: 0.97 }}
                onClick={() => navigate("/apply-pass")}
                className="bg-white text-red-700 px-10 py-4 rounded-full font-black text-sm hover:bg-red-50 transition-colors shadow-2xl">
                Apply Bus Pass
              </motion.button>
              <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
                onClick={() => navigate("/ticket-booking")}
                className="bg-black/20 border border-white/[0.22] text-white px-10 py-4 rounded-full font-semibold text-sm hover:bg-black/30 transition-colors backdrop-blur-sm cursor-pointer">
                Book a Ticket
              </motion.button>
            </div>
          </motion.div>
        </div>
      </section>

      <ChatBot />
    </div>
  );
};

/* ─────────────────────────────────────────────────
   ROOT EXPORT
───────────────────────────────────────────────── */
const Home = () => <HomeContent />;

export default Home;