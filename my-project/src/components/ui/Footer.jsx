import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { apiService } from "../../api/apiService";
import { FaBus, FaArrowUp } from "react-icons/fa6";

const R = "#C8102E";
const R2 = "#E8192E";
const R3 = "#8B0000";
const RG = "rgba(200,16,46,";
const BG = "#050508";
const BG2 = "#0A0A0E";
const BORDER = `${RG}0.15)`;
const MUTED = "#94a3b8";

const QUICK_LINKS = [
  { id: 1, label: "Home", to: "/" },
  { id: 2, label: "Bus Routes", to: "/bus-routes" },
  { id: 3, label: "Time Table", to: "/time-table" },
  { id: 4, label: "Live Tracking", to: "/live-tracking" },
  { id: 5, label: "Help & Info", to: "/information" },
];

const SERVICES = [
  { id: 101, label: "Ticket Booking", to: "/ticket-booking" },
  { id: 102, label: "Apply Bus Pass", to: "/apply-pass" },
  { id: 103, label: "Pass Status", to: "/pass-status" },
  { id: 104, label: "Pass Verification", to: "/pass-verification" },
];

const STATS = [
  { value: "250+", label: "ROUTES" },
  { value: "1,200+", label: "BUSES" },
  { value: "10L+", label: "DAILY RIDERS" },
  { value: "75+", label: "YEARS" },
];

const TICKER = [
  "250+ Active Routes",
  "Digital Bus Pass Applications",
  "Live Bus Tracking",
  "Night Bus Service",
  "Student & Senior Concessions",
  "24/7 Helpline Support",
  "75+ Years of Service",
  "AC & Non-AC Fleet",
];

function Newsletter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState(null); // { type: "success" | "error", text: string }
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setStatus({ type: "error", text: "Please enter a valid email address." });
      return;
    }
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await apiService.subscribeNewsletter(cleaned);
      setStatus({ type: "success", text: res?.message || "Subscribed for route updates." });
      setEmail("");
    } catch (err) {
      setStatus({
        type: "error",
        text: err.status !== undefined ? err.message : "Unable to subscribe while server is offline.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-2">
      <form onSubmit={submit} className="flex gap-2">
        <label htmlFor="footer-newsletter-email" className="sr-only">
          Email address for newsletter
        </label>
        <input
          id="footer-newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          className="flex-1 min-w-0 px-3 py-2 rounded-lg text-xs text-white placeholder:text-slate-500 bg-white/5 border border-rose-500/25 focus:border-red-500 outline-none"
        />
        <button
          type="submit"
          disabled={submitting}
          style={{ background: R }}
          className="px-3.5 py-2 rounded-lg text-white text-xs font-bold font-mono tracking-wider hover:opacity-90 disabled:opacity-60 transition cursor-pointer flex-shrink-0"
        >
          {submitting ? "..." : "JOIN"}
        </button>
      </form>
      {status && (
        <div
          role={status.type === "error" ? "alert" : "status"}
          className="px-3 py-2 rounded-lg text-xs font-semibold"
          style={{
            background: status.type === "error" ? "rgba(239,68,68,0.12)" : `${RG}0.12)`,
            border: `1px solid ${status.type === "error" ? "rgba(239,68,68,0.35)" : `${RG}0.35)`}`,
            color: status.type === "error" ? "#fca5a5" : "#fda4af",
          }}
        >
          {status.text}
        </div>
      )}
    </div>
  );
}

function BackToTop() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!show) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Back to top"
      style={{
        background: R,
        boxShadow: `0 6px 22px ${RG}0.5)`,
      }}
      className="no-print fixed bottom-6 left-6 z-40 w-10 h-10 rounded-xl text-white flex items-center justify-center hover:opacity-90 transition cursor-pointer"
    >
      <FaArrowUp size={14} aria-hidden="true" />
    </button>
  );
}

function FooterLink({ label, to }) {
  return (
    <li>
      <Link
        to={to}
        className="group flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
      >
        <span
          className="w-1.5 h-1.5 rounded-full bg-slate-600 group-hover:bg-red-500 transition-colors flex-shrink-0"
          aria-hidden="true"
        />
        {label}
      </Link>
    </li>
  );
}

function SectionHead({ children }) {
  return (
    <h3 className="text-white font-bold text-xs tracking-[0.18em] mb-4 flex items-center gap-2 font-mono uppercase">
      <span
        className="w-4 h-0.5 rounded-full flex-shrink-0"
        style={{ background: `linear-gradient(90deg, ${R}, transparent)` }}
        aria-hidden="true"
      />
      {children}
    </h3>
  );
}

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <>
      <style>{`
        @keyframes amtsFooterTicker { from { transform: translateX(0); } to { transform: translateX(-50%); } }
      `}</style>

      <BackToTop />

      <footer
        style={{ background: BG, color: "#cbd5e1", fontFamily: "'Outfit', sans-serif" }}
        className="relative overflow-hidden border-t border-rose-500/20"
      >
        {/* Ticker */}
        <div
          style={{
            background: `linear-gradient(90deg, #08000A, ${RG}0.12), #08000A)`,
            borderBottom: `1px solid ${BORDER}`,
          }}
          className="py-2 overflow-hidden"
          aria-hidden="true"
        >
          <div
            style={{
              display: "flex",
              width: "max-content",
              animation: "amtsFooterTicker 36s linear infinite",
              whiteSpace: "nowrap",
            }}
          >
            {[0, 1].map((dup) => (
              <div key={dup} className="flex gap-10 pr-10">
                {TICKER.map((item, i) => (
                  <span
                    key={i}
                    className="font-mono text-[11px] tracking-widest uppercase"
                    style={{ color: i % 2 === 0 ? "#fda4af" : "#94a3b8" }}
                  >
                    {item}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Stats Strip */}
        <div style={{ background: BG2, borderBottom: `1px solid ${BORDER}` }}>
          <div className="max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-rose-500/15">
            {STATS.map((s) => (
              <div key={s.label} className="text-center py-6 px-4">
                <div
                  className="text-2xl sm:text-3xl font-black leading-none mb-1"
                  style={{ color: R2, fontFamily: "'Playfair Display', serif" }}
                >
                  {s.value}
                </div>
                <div className="text-[11px] tracking-[0.2em] font-mono text-slate-400">
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Red accent stripe */}
        <div
          className="h-0.5"
          style={{
            background: `linear-gradient(90deg, transparent, ${R3}, ${R}, ${R2}, ${R}, ${R3}, transparent)`,
          }}
        />

        {/* Main Footer Grid */}
        <div className="max-w-6xl mx-auto px-6 py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-10">
            {/* Brand */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-white flex-shrink-0"
                  style={{
                    background: `linear-gradient(135deg, ${R3}, ${R})`,
                    boxShadow: `0 0 20px ${RG}0.35)`,
                  }}
                  aria-hidden="true"
                >
                  <FaBus size={18} />
                </div>
                <div>
                  <div className="text-white font-black text-xl tracking-wider leading-none">
                    AMTS
                  </div>
                  <div className="text-[10px] font-mono tracking-[0.2em] mt-1" style={{ color: R2 }}>
                    AHMEDABAD TRANSIT
                  </div>
                </div>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: MUTED }}>
                Connecting Ahmedabad since 1947 with safe, reliable, and affordable municipal city bus transport.
              </p>
            </div>

            {/* Quick Links */}
            <nav aria-label="Footer quick links">
              <SectionHead>Quick Links</SectionHead>
              <ul className="space-y-2.5">
                {QUICK_LINKS.map((l) => (
                  <FooterLink key={l.id} label={l.label} to={l.to} />
                ))}
              </ul>
            </nav>

            {/* Services */}
            <div>
              <SectionHead>Services</SectionHead>
              <ul className="space-y-2.5 mb-6">
                {SERVICES.map((l) => (
                  <FooterLink key={l.id} label={l.label} to={l.to} />
                ))}
              </ul>

              <div
                className="p-4 rounded-xl"
                style={{
                  background: `${RG}0.1)`,
                  border: `1px solid ${RG}0.35)`,
                }}
              >
                <div className="text-[10px] font-mono tracking-widest text-rose-300 mb-1">
                  EMERGENCY HELPLINE
                </div>
                <a
                  href="tel:18002333323"
                  className="text-white font-black text-lg hover:text-rose-200 transition block"
                  style={{ fontFamily: "'Playfair Display', serif" }}
                >
                  1800-233-3323
                </a>
                <p className="text-xs text-slate-400">Toll-free · 24/7 Active</p>
              </div>
            </div>

            {/* Contact & Newsletter */}
            <div>
              <SectionHead>Contact Us</SectionHead>
              <address className="not-italic space-y-2 text-sm text-slate-400 mb-6">
                <p>AMTS Office, Lal Darwaja, Ahmedabad, Gujarat 380001</p>
                <p>
                  <a href="mailto:support@amts.co.in" className="hover:text-white transition">
                    support@amts.co.in
                  </a>
                </p>
                <p>
                  <a href="tel:+919106506747" className="hover:text-white transition">
                    +91 91065 06747
                  </a>
                </p>
              </address>

              <p className="text-xs font-mono tracking-widest text-slate-300 mb-1 uppercase">
                Newsletter
              </p>
              <p className="text-xs text-slate-400 mb-3">Route updates and service notices.</p>
              <Newsletter />
            </div>
          </div>

          <div
            className="h-px mb-6"
            style={{ background: `linear-gradient(90deg, transparent, ${RG}0.3), transparent)` }}
          />

          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-400 font-mono">
            <p>© {year} AMTS · Ahmedabad Municipal Transport Service. All rights reserved.</p>
            <div className="flex flex-wrap gap-4">
              <Link to="/information" className="hover:text-white transition">
                City Guide
              </Link>
              <Link to="/bus-routes" className="hover:text-white transition">
                Routes
              </Link>
              <Link to="/time-table" className="hover:text-white transition">
                Timetable
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
