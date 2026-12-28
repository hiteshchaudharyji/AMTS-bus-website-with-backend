import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import amtsLogo from "../../assets/AMTS LOGO.png";

const R = "#C8102E";
const R2 = "#E8192E";
const R3 = "#8B0000";
const RG = "rgba(200,16,46,";

const ANNOUNCEMENTS = [
  "Route 101 operates frequently during peak hours (7 AM–10 AM)",
  "Apply for your Monthly Bus Pass online from your AMTS account",
  "Selected fleet buses equipped with wheelchair ramp access",
  "Night Bus service available from Lal Darwaja 10:30 PM onwards",
  "Use Live Tracking to check bus locations and station ETAs",
  "Student concession pass renewals open online",
];

function LiveClock() {
  const [time, setTime] = useState(() => new Date());

  useEffect(() => {
    let id = null;
    const start = () => {
      if (id !== null) return;
      id = setInterval(() => setTime(new Date()), 30000);
    };
    const stop = () => {
      if (id !== null) {
        clearInterval(id);
        id = null;
      }
    };
    const onVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        setTime(new Date());
        start();
      }
    };

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const fmt = time.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  const fmtDate = time.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="text-right leading-tight" aria-label={`Current time ${fmt}`}>
      <div className="text-white font-mono text-xs font-bold tracking-wider">{fmt}</div>
      <div className="text-rose-200/70 font-mono text-[10px] tracking-wider">{fmtDate}</div>
    </div>
  );
}

export default function Header() {
  const [marqueeStop, setMarqueeStop] = useState(false);

  return (
    <header className="w-full relative z-40" style={{ fontFamily: "'Outfit', sans-serif" }}>
      <style>{`
        @keyframes amtsMarqueeScroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @keyframes amtsBlink { 0%, 100% { opacity: 1; } 50% { opacity: 0.25; } }
      `}</style>

      {/* Top announcement marquee */}
      <div
        style={{
          background: `linear-gradient(90deg, #080005, ${RG}0.18), #080005)`,
          borderBottom: `1px solid ${RG}0.3)`,
        }}
        className="py-1.5 overflow-hidden relative"
        aria-label="Service announcements"
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: "48px",
            background: "linear-gradient(90deg,#080005,transparent)",
            zIndex: 2,
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 0,
            top: 0,
            bottom: 0,
            width: "48px",
            background: "linear-gradient(270deg,#080005,transparent)",
            zIndex: 2,
            pointerEvents: "none",
          }}
        />

        <div
          onMouseEnter={() => setMarqueeStop(true)}
          onMouseLeave={() => setMarqueeStop(false)}
          onFocus={() => setMarqueeStop(true)}
          onBlur={() => setMarqueeStop(false)}
          style={{
            display: "flex",
            width: "max-content",
            animation: "amtsMarqueeScroll 42s linear infinite",
            animationPlayState: marqueeStop ? "paused" : "running",
            whiteSpace: "nowrap",
          }}
        >
          {[0, 1].map((dup) => (
            <div key={dup} className="flex gap-10 pr-10" aria-hidden={dup === 1}>
              {ANNOUNCEMENTS.map((msg, i) => (
                <span
                  key={i}
                  className="font-mono text-[11px] tracking-wide"
                  style={{ color: i % 2 === 0 ? "#fda4af" : "#cbd5e1" }}
                >
                  {msg}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Institutional identity strip (navigation lives in the sticky Navbar below) */}
      <div
        style={{
          background: "linear-gradient(135deg, #070007, #0A000A)",
          borderBottom: `1px solid ${RG}0.2)`,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-3 sm:gap-4">
          <Link
            to="/"
            className="w-11 h-11 rounded-xl flex-shrink-0 flex items-center justify-center overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${R3}, ${R})`,
              border: `1px solid ${RG}0.4)`,
              boxShadow: `0 0 18px ${RG}0.3)`,
            }}
            aria-label="AMTS Home"
          >
            <img
              src={amtsLogo}
              alt="AMTS Logo"
              className="w-full h-full object-cover"
              decoding="async"
            />
          </Link>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p
                className="text-sm sm:text-lg font-black text-white leading-tight truncate"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                Ahmedabad Municipal <span style={{ color: R2 }}>Transport</span>
              </p>
              <span
                className="hidden sm:inline-block font-mono text-[10px] font-semibold tracking-widest px-2 py-0.5 rounded-full"
                style={{
                  color: "#fda4af",
                  background: `${RG}0.14)`,
                  border: `1px solid ${RG}0.35)`,
                }}
              >
                AMTS
              </span>
            </div>
            <p className="text-[11px] font-mono text-rose-200/70 truncate">
              Ahmedabad City Bus Portal · Smart Digital Transit
            </p>
          </div>

          <div className="hidden md:flex items-center gap-4 flex-shrink-0">
            <LiveClock />
          </div>

          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full flex-shrink-0"
            style={{
              background: `${RG}0.12)`,
              border: `1px solid ${RG}0.35)`,
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: R2,
                animation: "amtsBlink 1.5s infinite",
                display: "block",
              }}
              aria-hidden="true"
            />
            <span className="font-mono text-[10px] font-bold tracking-widest text-rose-200">
              LIVE
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
