import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppData } from "../../context/AppDataContext";
import { useTheme } from "../../context/ThemeContext";
import { formatLocalDate, getDaysLeftFrom } from "../../utils/dateUtils";
import {
  FaBus,
  FaCircleCheck,
  FaCircleXmark,
  FaClock,
  FaMagnifyingGlass,
} from "react-icons/fa6";

function useCountUp(target, duration = 900) {
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!target) {
      return;
    }
    let start = null;
    let frameId = 0;

    const step = (ts) => {
      if (start === null) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(ease * target));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, duration]);

  return target ? val : 0;
}

function StatusBadge({ status, daysLeft }) {
  if (status === "Pending Verification") {
    return (
      <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-amber-500/15 text-amber-500 border border-amber-500/30">
        <FaClock aria-hidden="true" /> Pending Verification
      </span>
    );
  }
  if (status === "Rejected") {
    return (
      <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-red-500/15 text-red-500 border border-red-500/30">
        <FaCircleXmark aria-hidden="true" /> Rejected
      </span>
    );
  }
  if (daysLeft === 0) {
    return (
      <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-red-500/15 text-red-500 border border-red-500/30">
        <FaCircleXmark aria-hidden="true" /> Expired
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
      <FaCircleCheck aria-hidden="true" /> Valid Pass
    </span>
  );
}

function Avatar({ src, name }) {
  const isRenderableImage = src && !src.startsWith("data:application/pdf");
  const initials = name
    ? name
        .split(" ")
        .filter(Boolean)
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "?";

  return (
    <div className="w-16 h-16 rounded-2xl overflow-hidden flex-shrink-0 border-2 border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center">
      {isRenderableImage ? (
        <img src={src} alt={name || "Pass holder"} className="w-full h-full object-cover" />
      ) : (
        <span className="text-xl font-black text-emerald-500">{initials}</span>
      )}
    </div>
  );
}

export default function PassVerification({ embedded = false }) {
  const { passes } = useAppData();
  const theme = useTheme();
  const navigate = useNavigate();

  const [today] = useState(() => new Date());
  const [pass, setPass] = useState(null);
  const [lookupId, setLookupId] = useState("");
  const [searched, setSearched] = useState(false);

  const isLifetime = pass?.expiry && String(pass.expiry).toLowerCase() === "lifetime";
  const rawDaysLeft = pass && (pass.status === "Active" || pass.status === "Verified")
    ? getDaysLeftFrom(pass.expiry, today)
    : 0;
  const daysLeft = useCountUp(rawDaysLeft, 900);

  function handleLookup(event) {
    event.preventDefault();
    const id = lookupId.trim().toLowerCase();
    if (!id) return;
    const found = passes.find((item) => String(item.id || "").toLowerCase() === id);
    setPass(found || null);
    setSearched(true);
  }

  function clearPass() {
    setPass(null);
    setLookupId("");
    setSearched(false);
  }

  return (
    <section
      style={{ background: theme.bg, color: theme.text }}
      className="py-12 px-4 sm:px-6 flex justify-center"
    >
      <div
        style={{
          background: theme.bg2,
          border: `1px solid ${theme.border}`,
          boxShadow: theme.shadowLg,
        }}
        className="w-full max-w-lg rounded-3xl overflow-hidden"
      >
        {/* Header */}
        <div
          style={{
            background: theme.isDark
              ? "linear-gradient(135deg, #022c22 0%, #064e3b 100%)"
              : "linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)",
            borderBottom: `1px solid ${theme.borderLight}`,
          }}
          className="px-6 py-4 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-md">
              <FaBus aria-hidden="true" />
            </div>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-500">
                AMTS
              </p>
              {embedded ? (
                <h2
                  className={`text-base font-black leading-tight ${
                    theme.isDark ? "text-emerald-50" : "text-emerald-950"
                  }`}
                >
                  Digital Pass Verification
                </h2>
              ) : (
                <h1
                  className={`text-base font-black leading-tight ${
                    theme.isDark ? "text-emerald-50" : "text-emerald-950"
                  }`}
                >
                  Digital Pass Verification
                </h1>
              )}
            </div>
          </div>
          <span
            className={`text-[10px] font-mono uppercase tracking-wider ${
              theme.isDark ? "text-emerald-300" : "text-emerald-700"
            }`}
          >
            {new Date().getFullYear()}
          </span>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {pass ? (
            <div className="space-y-5">
              <StatusBadge status={pass.status} daysLeft={rawDaysLeft} />

              <div className="flex items-start gap-4">
                <Avatar src={pass.image || pass.documentUrl} name={pass.name} />
                <div className="min-w-0 flex-1 space-y-1">
                  <h2 className="text-xl font-black truncate">{pass.name}</h2>
                  <p className="font-mono text-xs font-bold text-emerald-500 break-all">
                    {pass.id}
                  </p>
                  <p className="text-xs" style={{ color: theme.textMuted }}>
                    {pass.type} · {pass.zone || "All Zones"}
                  </p>
                </div>
              </div>

              {(pass.status === "Active" || pass.status === "Verified") && (
                <div
                  style={{ background: theme.bg3, border: `1px solid ${theme.borderLight}` }}
                  className="rounded-2xl p-4 flex items-center justify-between"
                >
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.textMuted }}>
                      {isLifetime ? "Validity" : "Days Remaining"}
                    </p>
                    <p className="text-3xl font-black text-emerald-500">
                      {isLifetime ? "Lifetime" : daysLeft}
                    </p>
                  </div>
                  <div className="text-right text-xs" style={{ color: theme.textMuted }}>
                    Expires: <span className="font-bold" style={{ color: theme.text }}>{formatLocalDate(pass.expiry)}</span>
                  </div>
                </div>
              )}

              {pass.status === "Rejected" && (
                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-500">
                  Reason: {pass.rejectionReason || "Document proof failed verification."}
                </div>
              )}

              <dl className="divide-y text-xs" style={{ borderColor: theme.borderLight }}>
                {[
                  { label: "Status", value: pass.status },
                  { label: "Issued On", value: formatLocalDate(pass.issued) },
                  { label: "Expiry Date", value: formatLocalDate(pass.expiry) },
                  { label: "Fare / Balance", value: pass.balance || "—" },
                  { label: "Category", value: pass.type || "—" },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="py-2.5 flex justify-between gap-4"
                    style={{ borderColor: theme.borderLight }}
                  >
                    <dt style={{ color: theme.textMuted }} className="font-semibold uppercase tracking-wide">
                      {row.label}
                    </dt>
                    <dd className="font-bold text-right">{row.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={clearPass}
                  style={{ border: `1px solid ${theme.borderLight}`, color: theme.text }}
                  className="flex-1 py-2.5 rounded-xl text-sm font-bold hover:border-emerald-500 transition cursor-pointer"
                >
                  Check Another
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/apply-pass")}
                  className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
                >
                  Apply / Renew
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="text-center py-4 space-y-2">
                <p className="text-lg font-black">Enter a Pass ID to Verify</p>
                <p className="text-xs max-w-xs mx-auto" style={{ color: theme.textMuted }}>
                  Verify your active, pending, or rejected AMTS digital bus pass records.
                </p>
              </div>

              {searched && !pass && (
                <div
                  role="alert"
                  className="p-3 rounded-xl text-xs font-semibold bg-red-500/10 border border-red-500/30 text-red-500"
                >
                  No pass found matching ID &ldquo;{lookupId.trim()}&rdquo; in your accessible records.
                </div>
              )}

              <form onSubmit={handleLookup} className="space-y-3">
                <label htmlFor="verify-pass-id" className="sr-only">
                  Pass ID
                </label>
                <input
                  id="verify-pass-id"
                  type="text"
                  required
                  value={lookupId}
                  onChange={(e) => {
                    setLookupId(e.target.value);
                    if (searched) setSearched(false);
                  }}
                  placeholder="e.g. AMTS-REQ-123456"
                  style={{
                    background: theme.bg3,
                    borderColor: theme.borderLight,
                    color: theme.text,
                  }}
                  className="w-full px-4 py-3 rounded-xl border text-sm font-mono outline-none focus:border-emerald-500 transition"
                />
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
                >
                  <FaMagnifyingGlass aria-hidden="true" /> Verify Pass
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
