import { useState } from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { useAppData } from "../../context/AppDataContext";
import { useAuth } from "../../context/AuthContext";
import {
  FaClock,
  FaCircleCheck,
  FaCircleXmark,
  FaIdCard,
  FaShieldHalved,
  FaDownload,
  FaUser,
  FaFilePdf,
} from "react-icons/fa6";

function calculateAge(dobStr, referenceDate) {
  if (!dobStr) return "N/A";
  const dob = new Date(`${dobStr}T00:00:00`);
  if (Number.isNaN(dob.getTime()) || dob > referenceDate) return "N/A";
  let age = referenceDate.getFullYear() - dob.getFullYear();
  const monthDiff = referenceDate.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < dob.getDate())) {
    age -= 1;
  }
  return `${age} Yrs`;
}

function QRCodeImage({ data }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-28 h-28 mx-auto rounded-xl border border-white/20 bg-white/10 flex items-center justify-center p-2 text-[10px] font-mono text-slate-300 text-center break-all">
        {data}
      </div>
    );
  }

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(data)}&size=160x160&color=000000&bgcolor=ffffff`;
  return (
    <img
      src={qrUrl}
      alt={`QR code for pass ${data}`}
      loading="lazy"
      onError={() => setFailed(true)}
      className="w-28 h-28 mx-auto rounded-xl border border-black/10 shadow-sm p-1.5 bg-white"
    />
  );
}

export default function PassStatus() {
  const theme = useTheme();
  const { passes } = useAppData();
  const { user, isAdmin } = useAuth();
  const [today] = useState(() => new Date());

  // Filter passes strictly by authenticated user ID (or exact email for legacy records without ownerUserId)
  const myPasses = isAdmin
    ? passes
    : passes.filter((p) => {
        if (p.ownerUserId) {
          return Boolean(user?.id && p.ownerUserId === user.id);
        }
        return Boolean(
          p.email &&
            user?.email &&
            p.email.toLowerCase() === user.email.toLowerCase()
        );
      });

  const [selectedPassIndex, setSelectedPassIndex] = useState(0);
  const safeIndex = selectedPassIndex < myPasses.length ? selectedPassIndex : 0;
  const activePass = myPasses[safeIndex] || null;

  const isPdfDoc = Boolean(activePass?.documentUrl?.startsWith("data:application/pdf"));
  const isApproved = activePass?.status === "Active" || activePass?.status === "Verified";

  return (
    <section
      style={{
        minHeight: "100vh",
        background: theme.bg,
        color: theme.text,
      }}
      className="px-4 sm:px-6 py-12 md:py-16"
    >
      <div className="max-w-4xl mx-auto">
        <div className="no-print text-center mb-8">
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase mb-3"
            style={{ background: theme.redSoft, color: theme.red }}
          >
            <FaShieldHalved aria-hidden="true" /> Private Passenger Vault &amp; Digital Card
          </div>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight mb-3">
            My Digital Bus Passes
          </h1>
          <p className="text-sm md:text-base max-w-md mx-auto" style={{ color: theme.textMuted }}>
            Logged in as <span className="font-bold text-red-500">{user?.name}</span> ({user?.email}).
          </p>
        </div>

        {myPasses.length > 1 && (
          <div className="no-print flex flex-wrap gap-2 justify-center mb-8 text-xs">
            {myPasses.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPassIndex(idx)}
                style={{
                  background: safeIndex === idx ? theme.red : theme.bg3,
                  color: safeIndex === idx ? "#ffffff" : theme.text,
                  borderColor: theme.borderLight,
                }}
                className="px-4 py-2 rounded-xl border font-mono font-bold transition cursor-pointer"
              >
                {p.id} ({p.status})
              </button>
            ))}
          </div>
        )}

        {activePass ? (
          <div className="space-y-8">
            <div
              style={{
                background: theme.bg2,
                border: `1px solid ${theme.border}`,
                boxShadow: theme.shadow,
              }}
              className="no-print p-6 rounded-3xl space-y-4"
            >
              <div
                className="flex flex-wrap justify-between items-center gap-3 border-b pb-4"
                style={{ borderColor: theme.borderLight }}
              >
                <div>
                  <div className="text-xs font-mono text-sky-500">
                    Pass Reference ID: {activePass.id}
                  </div>
                  <h2 className="text-xl font-black">{activePass.name}</h2>
                  <div className="text-xs" style={{ color: theme.textMuted }}>
                    {activePass.type} · {activePass.zone || "All Zones"}
                  </div>
                </div>

                <div>
                  {activePass.status === "Pending Verification" && (
                    <span className="px-4 py-2 rounded-full text-xs font-extrabold bg-amber-500/15 text-amber-500 border border-amber-500/30 flex items-center gap-2">
                      <FaClock aria-hidden="true" /> Verification Pending
                    </span>
                  )}
                  {isApproved && (
                    <span className="px-4 py-2 rounded-full text-xs font-extrabold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 flex items-center gap-2">
                      <FaCircleCheck aria-hidden="true" /> Approved &amp; Active
                    </span>
                  )}
                  {activePass.status === "Rejected" && (
                    <span className="px-4 py-2 rounded-full text-xs font-extrabold bg-red-500/15 text-red-500 border border-red-500/30 flex items-center gap-2">
                      <FaCircleXmark aria-hidden="true" /> Application Rejected
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                <div className="space-y-1">
                  <div className="w-8 h-8 rounded-full bg-emerald-500 text-white font-bold mx-auto flex items-center justify-center text-sm">
                    ✓
                  </div>
                  <div className="font-bold text-[11px]">1. Submitted</div>
                </div>

                <div className="space-y-1">
                  <div
                    className={`w-8 h-8 rounded-full font-bold mx-auto flex items-center justify-center text-sm ${
                      isApproved
                        ? "bg-emerald-500 text-white"
                        : activePass.status === "Rejected"
                        ? "bg-red-500 text-white"
                        : "bg-amber-500 text-black"
                    }`}
                  >
                    {isApproved ? "✓" : activePass.status === "Rejected" ? "✕" : "…"}
                  </div>
                  <div className="font-bold text-[11px]">2. Document Review</div>
                </div>

                <div className="space-y-1">
                  <div
                    className={`w-8 h-8 rounded-full font-bold mx-auto flex items-center justify-center text-sm ${
                      isApproved ? "bg-emerald-500 text-white" : "bg-slate-600 text-slate-200"
                    }`}
                  >
                    {isApproved ? "✓" : "3"}
                  </div>
                  <div className="font-bold text-[11px]">3. Pass Issued</div>
                </div>
              </div>
            </div>

            {activePass.status === "Pending Verification" && (
              <div className="no-print p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs space-y-1">
                <div className="font-bold text-sm">Verification Under Review</div>
                <p>
                  Your uploaded proof ({activePass.documentType || "ID document"}) is awaiting review by an AMTS officer.
                </p>
              </div>
            )}

            {activePass.status === "Rejected" && (
              <div className="no-print p-5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs space-y-2">
                <div className="font-bold text-sm">Application Rejected</div>
                <p>
                  Reason:{" "}
                  {activePass.rejectionReason ||
                    "Uploaded document failed verification. Please re-apply with clear proof."}
                </p>
                <Link to="/apply-pass" className="inline-block underline font-bold">
                  Submit a new application
                </Link>
              </div>
            )}

            {isApproved && (
              <div className="space-y-4">
                <div className="no-print flex flex-wrap justify-between items-center gap-3">
                  <h2 className="text-lg font-extrabold flex items-center gap-2">
                    <FaIdCard className="text-emerald-500" aria-hidden="true" /> Official AMTS Digital Smart Pass
                  </h2>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    style={{ background: theme.red, color: "#ffffff" }}
                    className="px-5 py-2.5 rounded-xl font-extrabold text-xs flex items-center gap-2 shadow-lg hover:opacity-90 transition cursor-pointer"
                  >
                    <FaDownload aria-hidden="true" /> Print / Save as PDF
                  </button>
                </div>

                <article
                  style={{
                    background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",
                    borderColor: "#334155",
                    boxShadow: "0 20px 45px rgba(0,0,0,0.45)",
                    color: "#ffffff",
                  }}
                  className="p-6 md:p-8 rounded-3xl border-2 relative overflow-hidden space-y-6"
                >
                  <div
                    className="absolute -right-8 -bottom-8 opacity-5 text-9xl font-black pointer-events-none select-none"
                    aria-hidden="true"
                  >
                    AMTS
                  </div>

                  <div className="flex flex-wrap justify-between items-center gap-3 border-b border-white/10 pb-4">
                    <div>
                      <div className="text-xs font-black tracking-widest text-rose-400 uppercase">
                        Ahmedabad Municipal Transport Service
                      </div>
                      <div className="text-sm font-extrabold text-slate-200">
                        Digital Smart Pass Record
                      </div>
                    </div>

                    <div className="font-mono text-[10px] text-emerald-400 font-extrabold border border-emerald-500/30 px-2.5 py-1 rounded-full bg-emerald-500/10">
                      VERIFIED
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                    <div className="text-center space-y-2">
                      <div className="w-24 h-28 mx-auto rounded-2xl overflow-hidden border-2 border-red-500/40 bg-slate-800 shadow-md flex items-center justify-center">
                        {isPdfDoc ? (
                          <div className="text-center text-rose-300 space-y-1 p-2">
                            <FaFilePdf className="text-3xl mx-auto" aria-hidden="true" />
                            <span className="text-[10px] font-bold block">PDF on File</span>
                          </div>
                        ) : (
                          <FaUser className="text-4xl text-slate-400" aria-hidden="true" />
                        )}
                      </div>
                      <div className="text-xs font-bold text-slate-300">
                        {activePass.documentType ? "Proof Verified" : "Pass Holder"} · Age:{" "}
                        <span className="text-white font-black">
                          {calculateAge(activePass.dob, today)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase font-bold">
                          Pass Holder Name
                        </div>
                        <div className="text-base font-black text-white">{activePass.name}</div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase font-bold">
                            Pass Type
                          </div>
                          <div className="font-extrabold text-sky-400">{activePass.type}</div>
                        </div>

                        <div>
                          <div className="text-[10px] text-slate-400 uppercase font-bold">
                            Zone Limit
                          </div>
                          <div className="font-extrabold text-amber-400">
                            {activePass.zone || "All Zones"}
                          </div>
                        </div>

                        <div>
                          <div className="text-[10px] text-slate-400 uppercase font-bold">
                            Card ID
                          </div>
                          <div className="font-mono font-extrabold text-rose-400 break-all">
                            {activePass.id}
                          </div>
                        </div>

                        <div>
                          <div className="text-[10px] text-slate-400 uppercase font-bold">
                            Valid Until
                          </div>
                          <div className="font-bold text-emerald-400">{activePass.expiry}</div>
                        </div>
                      </div>
                    </div>

                    <div className="text-center p-3 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                      <QRCodeImage data={activePass.qrData || activePass.id} />
                      <div className="text-[9px] font-mono text-slate-400 font-bold uppercase tracking-wider">
                        Scan at Conductor Terminal
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-white/10 pt-3 flex flex-wrap justify-between items-center gap-2 text-[10px] text-slate-400">
                    <div>
                      Issuing Authority:{" "}
                      <span className="font-bold text-slate-200">
                        AMTS Central Transport Bureau
                      </span>
                    </div>
                    <div className="font-mono text-emerald-400 font-bold">
                      Issued: {activePass.issued || "—"}
                    </div>
                  </div>
                </article>
              </div>
            )}
          </div>
        ) : (
          <div
            style={{ background: theme.bg2, border: `1px solid ${theme.border}` }}
            className="p-12 rounded-3xl text-center space-y-4"
          >
            <h2 className="text-xl font-bold">No Bus Pass Records Found</h2>
            <p className="text-xs max-w-sm mx-auto" style={{ color: theme.textMuted }}>
              You haven&apos;t submitted any bus pass applications yet for{" "}
              <span className="font-bold">{user?.email}</span>.
            </p>
            <Link
              to="/apply-pass"
              style={{ background: theme.red, color: "#ffffff" }}
              className="inline-block px-5 py-2.5 rounded-xl text-xs font-bold hover:opacity-90 transition"
            >
              Apply for a Bus Pass
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
