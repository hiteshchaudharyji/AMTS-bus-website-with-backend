import React, { useState, useEffect } from "react";
import { useTheme } from "../../context/ThemeContext";
import { useAppData } from "../../context/AppDataContext";
import PassVerification from "./PassVerification";
import { 
  FaPlus, 
  FaTrash, 
  FaCircleCheck, 
  FaChartLine, 
  FaRoute, 
  FaIdCard,
  FaShieldHalved,
  FaArrowUpRightFromSquare,
  FaFileContract,
  FaCircleXmark,
  FaEye,
  FaClock
} from "react-icons/fa6";

const AdminPanel = () => {
  const theme = useTheme();
  const { 
    routes,
    routesLoading,
    routesError,
    refreshRoutes,
    passes, 
    revenue, 
    addRoute, 
    removeRoute, 
    issuePass, 
    approvePass,
    rejectPass,
    removePass 
  } = useAppData();

  const [activeTab, setActiveTab] = useState("overview");
  const [selectedDocPreview, setSelectedDocPreview] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectingPassId, setRejectingPassId] = useState(null);
  const [feedback, setFeedback] = useState(null); // { type: "error" | "success", text: string }
  const [savingRoute, setSavingRoute] = useState(false);
  const [issuingPass, setIssuingPass] = useState(false);
  const [busyPassId, setBusyPassId] = useState(null);
  const [deletingRouteId, setDeletingRouteId] = useState(null);

  useEffect(() => {
    if (!selectedDocPreview && !rejectingPassId) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setSelectedDocPreview(null);
        setRejectingPassId(null);
        setRejectionReason("");
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selectedDocPreview, rejectingPassId]);

  const DEFAULT_ROUTE_FORM = {
    code: "",
    from: "",
    to: "",
    type: "Regular",
    start: "06:00",
    end: "07:00",
    firstBus: "06:00",
    lastBus: "22:00",
    headwayMinutes: 15,
    distance: 10,
    seats: 40,
    fare: 20,
    frequency: "Every 15 min",
  };

  // Route Form State
  const [newRoute, setNewRoute] = useState(DEFAULT_ROUTE_FORM);

  const createDefaultPassForm = () => ({
    name: "",
    type: "Monthly Student",
    zone: "All Zones",
  });

  // Pass Form State
  const [newPass, setNewPass] = useState(createDefaultPassForm);

  const [searchTerm, setSearchTerm] = useState("");

  const pendingPasses = passes.filter((p) => p.status === "Pending Verification");
  const activePassesList = passes.filter((p) => p.status === "Active" || p.status === "Verified");
  const rejectedPassesList = passes.filter((p) => p.status === "Rejected");

  const showFeedback = (type, text) => setFeedback({ type, text });

  const handleCreateRoute = async (e) => {
    e.preventDefault();
    const code = newRoute.code.trim();
    const from = newRoute.from.trim();
    const to = newRoute.to.trim();
    if (!code || !from || !to) {
      showFeedback("error", "Please fill in required fields (Route Code, From, To).");
      return;
    }
    const headway = Math.max(1, Math.min(120, Number.parseInt(newRoute.headwayMinutes, 10) || 15));
    const distance = Math.max(0.1, Number(newRoute.distance) || 10);
    const seats = Math.max(0, Math.min(120, Number.parseInt(newRoute.seats, 10) || 0));
    const fare = Math.max(0, Number(newRoute.fare) || 0);

    setSavingRoute(true);
    try {
      await addRoute({
        ...newRoute,
        code,
        from,
        to,
        firstBus: newRoute.firstBus || newRoute.start || "06:00",
        lastBus: newRoute.lastBus || "22:00",
        headwayMinutes: headway,
        distance,
        seats,
        fare,
        frequency: newRoute.frequency.trim() || `Every ${headway} min`,
      });
      setNewRoute(DEFAULT_ROUTE_FORM);
      showFeedback("success", `Route ${code} saved successfully.`);
    } catch (err) {
      showFeedback("error", err.message || "Failed to create route.");
    } finally {
      setSavingRoute(false);
    }
  };

  const handleCreatePass = async (e) => {
    e.preventDefault();
    if (!newPass.name.trim()) {
      showFeedback("error", "Please enter pass holder name.");
      return;
    }
    setIssuingPass(true);
    try {
      await issuePass({
        ...newPass,
        name: newPass.name.trim(),
        status: "Active",
      });
      setNewPass(createDefaultPassForm());
      showFeedback("success", "Digital pass issued successfully.");
    } catch (err) {
      showFeedback("error", err.message || "Failed to issue pass.");
    } finally {
      setIssuingPass(false);
    }
  };

  const handleApprove = async (id) => {
    setBusyPassId(id);
    try {
      await approvePass(id);
      setSelectedDocPreview(null);
      setRejectingPassId(null);
      setRejectionReason("");
      showFeedback("success", `Pass ${id} approved.`);
    } catch (err) {
      showFeedback("error", err.message || "Failed to approve pass.");
    } finally {
      setBusyPassId(null);
    }
  };

  const handleRejectConfirm = async (id) => {
    setBusyPassId(id);
    try {
      await rejectPass(id, rejectionReason.trim() || "Uploaded document failed verification checks.");
      setRejectingPassId(null);
      setRejectionReason("");
      setSelectedDocPreview(null);
      showFeedback("success", `Pass ${id} rejected.`);
    } catch (err) {
      showFeedback("error", err.message || "Failed to reject pass.");
    } finally {
      setBusyPassId(null);
    }
  };

  const handleDeleteRoute = async (id) => {
    if (!window.confirm("Delete this route permanently?")) return;
    setDeletingRouteId(id);
    try {
      await removeRoute(id);
      showFeedback("success", "Route deleted.");
    } catch (err) {
      showFeedback("error", err.message || "Failed to delete route.");
    } finally {
      setDeletingRouteId(null);
    }
  };

  const handleDeletePass = async (id) => {
    if (!window.confirm(`Revoke pass ${id}?`)) return;
    setBusyPassId(id);
    try {
      await removePass(id);
      showFeedback("success", `Pass ${id} revoked.`);
    } catch (err) {
      showFeedback("error", err.message || "Failed to revoke pass.");
    } finally {
      setBusyPassId(null);
    }
  };

  const q = searchTerm.trim().toLowerCase();
  const filteredRoutes = routes.filter(
    (r) =>
      String(r.code || "").toLowerCase().includes(q) ||
      (r.from || "").toLowerCase().includes(q) ||
      (r.to || "").toLowerCase().includes(q)
  );

  return (
    <div
      style={{
        background: theme.bg,
        color: theme.text,
        minHeight: "100vh",
        padding: "32px 24px",
      }}
    >
      <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div
                style={{
                  background: "linear-gradient(135deg, #C8102E, #E8192E)",
                  boxShadow: "0 8px 20px rgba(200,16,46,0.3)",
                }}
                className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl font-bold"
              >
                <FaShieldHalved />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                  AMTS Admin Operations
                </h1>
                <p className="text-sm" style={{ color: theme.textMuted }}>
                  Control panel for routes, pass document approvals, verification & live fleet
                </p>
              </div>
            </div>
          </div>

          {/* Pending Approval Badge */}
          <div className="flex items-center gap-3">
            {pendingPasses.length > 0 && (
              <button
                onClick={() => setActiveTab("approvals")}
                className="px-4 py-2 rounded-xl flex items-center gap-2 text-xs font-bold bg-amber-500/15 border border-amber-500/30 text-amber-500 animate-pulse cursor-pointer"
              >
                <FaClock /> {pendingPasses.length} Pending Document Approvals
              </button>
            )}
            <div
              style={{
                background: theme.bg2,
                border: `1px solid ${theme.border}`,
              }}
              className="px-4 py-2 rounded-xl flex items-center gap-3 text-xs font-semibold"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>System Operational</span>
            </div>
          </div>
        </div>

        {/* Inline Feedback Banner */}
        {feedback && (
          <div
            role="status"
            className={`mb-6 p-3.5 rounded-xl text-xs font-semibold flex justify-between items-center border ${
              feedback.type === "error"
                ? "bg-red-500/10 border-red-500/30 text-red-500"
                : "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss notification"
              className="font-bold px-2 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Admin operations sections"
          style={{
            borderBottom: `1px solid ${theme.borderLight}`,
          }}
          className="flex flex-wrap gap-2 mb-8"
        >
          {[
            { id: "overview", label: "Overview", icon: FaChartLine },
            { 
              id: "approvals", 
              label: `Document Approvals (${pendingPasses.length})`, 
              icon: FaFileContract, 
              badge: pendingPasses.length 
            },
            { id: "routes", label: `Routes (${routes.length})`, icon: FaRoute },
            { id: "passes", label: `Issued Passes (${activePassesList.length})`, icon: FaIdCard },
            { id: "verify", label: "Pass Verification Tool", icon: FaCircleCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: isActive ? theme.redSoft : "transparent",
                  color: isActive ? theme.red : theme.textMuted,
                  borderBottom: isActive ? `3px solid ${theme.red}` : "3px solid transparent",
                  transition: "all 0.2s ease",
                }}
                className="px-5 py-3 font-semibold text-sm flex items-center gap-2 rounded-t-lg cursor-pointer relative"
              >
                <Icon /> {tab.label}
                {tab.badge > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-black">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Overview */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  title: "Today's Revenue",
                  value: `₹${revenue.today.toLocaleString("en-IN")}`,
                  sub: `Month: ₹${revenue.month.toLocaleString("en-IN")} · ${revenue.totalTrips} bookings`,
                  icon: FaChartLine,
                  color: "#10b981",
                },
                {
                  title: "Pending Approvals",
                  value: pendingPasses.length,
                  sub: "Awaiting Admin document review",
                  icon: FaFileContract,
                  color: "#f59e0b",
                },
                {
                  title: "Configured Routes",
                  value: routes.length,
                  sub: "Includes intermediate stops",
                  icon: FaRoute,
                  color: "#0ea5e9",
                },
                {
                  title: "Active Issued Passes",
                  value: activePassesList.length,
                  sub: "Verified digital passes",
                  icon: FaIdCard,
                  color: "#8b5cf6",
                },
              ].map((stat, idx) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={idx}
                    style={{
                      background: theme.bg2,
                      border: `1px solid ${theme.border}`,
                      boxShadow: theme.shadow,
                    }}
                    className="p-6 rounded-2xl flex flex-col justify-between"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <span className="text-sm font-semibold" style={{ color: theme.textMuted }}>
                        {stat.title}
                      </span>
                      <div
                        style={{ background: `${stat.color}15`, color: stat.color }}
                        className="p-3 rounded-xl text-lg"
                      >
                        <Icon />
                      </div>
                    </div>
                    <div>
                      <div className="text-3xl font-extrabold mb-1">{stat.value}</div>
                      <div className="text-xs font-medium" style={{ color: theme.textSub }}>
                        {stat.sub}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Actions & Pending List Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Quick Actions Panel */}
              <div
                style={{
                  background: theme.bg2,
                  border: `1px solid ${theme.border}`,
                }}
                className="p-6 rounded-2xl"
              >
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <FaPlus style={{ color: theme.red }} /> Admin Shortcut Panel
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    onClick={() => setActiveTab("approvals")}
                    style={{
                      background: theme.bg3,
                      border: `1px solid ${theme.borderLight}`,
                    }}
                    className="p-4 rounded-xl text-left hover:scale-[1.02] transition"
                  >
                    <div className="font-bold text-sm mb-1 flex items-center justify-between text-amber-500">
                      Verify Pending Documents <FaArrowUpRightFromSquare className="text-xs" />
                    </div>
                    <p className="text-xs" style={{ color: theme.textMuted }}>
                      {pendingPasses.length} pending pass document submissions
                    </p>
                  </button>

                  <button
                    onClick={() => setActiveTab("routes")}
                    style={{
                      background: theme.bg3,
                      border: `1px solid ${theme.borderLight}`,
                    }}
                    className="p-4 rounded-xl text-left hover:scale-[1.02] transition"
                  >
                    <div className="font-bold text-sm mb-1 flex items-center justify-between">
                      Add Route & Stations <FaArrowUpRightFromSquare className="text-xs" />
                    </div>
                    <p className="text-xs" style={{ color: theme.textMuted }}>
                      Configure intermediate stops & bus schedules
                    </p>
                  </button>
                </div>
              </div>

              {/* Recent Pending Verification Queue */}
              <div
                style={{
                  background: theme.bg2,
                  border: `1px solid ${theme.border}`,
                }}
                className="p-6 rounded-2xl"
              >
                <h3 className="text-lg font-bold mb-4 flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <FaFileContract style={{ color: "#f59e0b" }} /> Pending Review Queue
                  </span>
                  <span className="text-xs font-normal" style={{ color: theme.textMuted }}>
                    {pendingPasses.length} Requests
                  </span>
                </h3>

                {pendingPasses.length === 0 ? (
                  <div className="text-center py-8 text-xs" style={{ color: theme.textMuted }}>
                    ✓ All applicant document submissions verified! No pending requests.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingPasses.slice(0, 3).map((p) => (
                      <div
                        key={p.id}
                        style={{
                          background: theme.bg3,
                          border: `1px solid ${theme.borderLight}`,
                        }}
                        className="p-3.5 rounded-xl flex items-center justify-between"
                      >
                        <div>
                          <div className="font-bold text-sm">{p.name}</div>
                          <div className="text-xs" style={{ color: theme.textMuted }}>
                            {p.type} · Doc: {p.documentType}
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setActiveTab("approvals");
                            setSelectedDocPreview(p);
                          }}
                          style={{ background: theme.red, color: "white" }}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold hover:opacity-90 transition cursor-pointer"
                        >
                          Review
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Document Verification & Approvals */}
        {activeTab === "approvals" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xl font-extrabold">Pass Document Approvals Dashboard</h3>
                <p className="text-xs" style={{ color: theme.textMuted }}>
                  Review user uploaded Aadhar Cards / Student IDs and approve digital pass issuance
                </p>
              </div>
              <div className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-500">
                {pendingPasses.length} Applications Awaiting Review
              </div>
            </div>

            {pendingPasses.length === 0 ? (
              <div
                style={{ background: theme.bg2, border: `1px solid ${theme.border}` }}
                className="p-12 rounded-2xl text-center space-y-3"
              >
                <div className="text-4xl text-emerald-500">🎉</div>
                <h4 className="text-lg font-bold">No Pending Approvals!</h4>
                <p className="text-xs" style={{ color: theme.textMuted }}>
                  All submitted pass applications have been reviewed and processed.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {pendingPasses.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      background: theme.bg2,
                      border: `1px solid ${theme.border}`,
                      boxShadow: theme.shadow,
                    }}
                    className="p-6 rounded-2xl space-y-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <div className="font-extrabold text-base">{p.name}</div>
                          <div className="text-xs font-mono" style={{ color: theme.red }}>
                            App ID: {p.id}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase bg-amber-500/15 text-amber-500">
                          Pending Review
                        </span>
                      </div>

                      {/* Applicant Metadata */}
                      <div
                        style={{ background: theme.bg3, border: `1px solid ${theme.borderLight}` }}
                        className="p-3.5 rounded-xl space-y-1.5 text-xs mb-4"
                      >
                        <div className="flex justify-between">
                          <span style={{ color: theme.textMuted }}>Pass Category:</span>
                          <span className="font-bold">{p.type}</span>
                        </div>
                        <div className="flex justify-between">
                          <span style={{ color: theme.textMuted }}>Contact Email:</span>
                          <span>{p.email}</span>
                        </div>
                        <div className="flex justify-between">
                          <span style={{ color: theme.textMuted }}>Phone:</span>
                          <span>{p.phone}</span>
                        </div>
                        <div className="flex justify-between">
                          <span style={{ color: theme.textMuted }}>Proof Document:</span>
                          <span className="font-bold text-sky-500">{p.documentType}</span>
                        </div>
                      </div>

                      {/* Document Thumbnail Preview */}
                      {p.documentUrl ? (
                        <button
                          type="button"
                          onClick={() => setSelectedDocPreview(p)}
                          style={{ background: theme.bg3, border: `1px dashed ${theme.borderLight}`, color: theme.text }}
                          className="w-full p-3 rounded-xl text-center cursor-pointer hover:border-red-500 transition group"
                        >
                          <div className="flex items-center justify-center gap-2 text-xs font-bold mb-2">
                            <FaEye aria-hidden="true" /> Click to Inspect Uploaded Document
                          </div>
                          {p.documentUrl.startsWith("data:application/pdf") ? (
                            <div className="h-28 flex items-center justify-center rounded-lg bg-sky-500/10 text-sky-500 text-xs font-bold">
                              PDF Document: {p.documentName || "document.pdf"}
                            </div>
                          ) : (
                            <img
                              src={p.documentUrl}
                              alt={`Document proof for ${p.name}`}
                              loading="lazy"
                              className="h-28 object-cover mx-auto rounded-lg group-hover:scale-105 transition"
                            />
                          )}
                        </button>
                      ) : (
                        <div
                          style={{ background: theme.bg3, border: `1px dashed ${theme.borderLight}`, color: theme.textMuted }}
                          className="p-4 rounded-xl text-center text-xs"
                        >
                          No document uploaded.
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        disabled={busyPassId === p.id}
                        onClick={() => setRejectingPassId(p.id)}
                        style={{ border: "1px solid #ef4444", color: "#ef4444" }}
                        className="flex-1 py-2.5 rounded-xl font-bold text-xs hover:bg-red-500/10 disabled:opacity-50 transition cursor-pointer flex items-center justify-center gap-1"
                      >
                        <FaCircleXmark aria-hidden="true" /> Reject
                      </button>
                      <button
                        type="button"
                        disabled={busyPassId === p.id}
                        onClick={() => handleApprove(p.id)}
                        style={{ background: "#10b981", color: "white" }}
                        className="flex-[2] py-2.5 rounded-xl font-bold text-xs hover:opacity-90 disabled:opacity-50 transition cursor-pointer flex items-center justify-center gap-1 shadow-md"
                      >
                        <FaCircleCheck aria-hidden="true" /> {busyPassId === p.id ? "Processing..." : "Approve & Issue Pass"}
                      </button>
                    </div>

                    {/* Rejection Reason Input */}
                    {rejectingPassId === p.id && (
                      <div className="mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/30 space-y-2">
                        <label htmlFor={`reject-reason-${p.id}`} className="text-xs font-bold text-red-500 block">
                          Rejection Reason:
                        </label>
                        <input
                          id={`reject-reason-${p.id}`}
                          type="text"
                          placeholder="e.g. Invalid document image blurred"
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          style={{ background: theme.bg2, borderColor: theme.borderLight, color: theme.text }}
                          className="w-full p-2 rounded-lg text-xs border outline-none focus:border-red-500"
                        />
                        <div className="flex gap-2 justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setRejectingPassId(null);
                              setRejectionReason("");
                            }}
                            className="px-3 py-1 rounded text-xs font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={busyPassId === p.id}
                            onClick={() => handleRejectConfirm(p.id)}
                            className="px-3 py-1 bg-red-500 text-white rounded text-xs font-bold disabled:opacity-50 cursor-pointer"
                          >
                            {busyPassId === p.id ? "Rejecting..." : "Confirm Reject"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Manage Routes */}
        {activeTab === "routes" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Create Route Form */}
            <div
              style={{
                background: theme.bg2,
                border: `1px solid ${theme.border}`,
              }}
              className="p-6 rounded-2xl h-fit"
            >
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <FaPlus style={{ color: theme.red }} /> Create Route
              </h3>
              <form onSubmit={handleCreateRoute} className="space-y-4">
                <div>
                  <label htmlFor="admin-route-code" className="text-xs font-semibold block mb-1">Route Code *</label>
                  <input
                    id="admin-route-code"
                    type="text"
                    required
                    placeholder="e.g. 601"
                    value={newRoute.code}
                    onChange={(e) => setNewRoute({ ...newRoute, code: e.target.value })}
                    style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                    className="w-full p-2.5 rounded-xl text-sm border outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="admin-route-from" className="text-xs font-semibold block mb-1">From *</label>
                    <input
                      id="admin-route-from"
                      type="text"
                      required
                      placeholder="Start point"
                      value={newRoute.from}
                      onChange={(e) => setNewRoute({ ...newRoute, from: e.target.value })}
                      style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                      className="w-full p-2.5 rounded-xl text-sm border outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-route-to" className="text-xs font-semibold block mb-1">To *</label>
                    <input
                      id="admin-route-to"
                      type="text"
                      required
                      placeholder="End point"
                      value={newRoute.to}
                      onChange={(e) => setNewRoute({ ...newRoute, to: e.target.value })}
                      style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                      className="w-full p-2.5 rounded-xl text-sm border outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="admin-route-type" className="text-xs font-semibold block mb-1">Type</label>
                    <select
                      id="admin-route-type"
                      value={newRoute.type}
                      onChange={(e) => setNewRoute({ ...newRoute, type: e.target.value })}
                      style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                      className="w-full p-2.5 rounded-xl text-sm border outline-none"
                    >
                      <option value="Regular">Regular</option>
                      <option value="Electric">Electric</option>
                      <option value="Express">Express</option>
                      <option value="Mini">Mini</option>
                      <option value="AC">AC</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="admin-route-fare" className="text-xs font-semibold block mb-1">Fare (₹)</label>
                    <input
                      id="admin-route-fare"
                      type="number"
                      min={0}
                      value={newRoute.fare}
                      onChange={(e) => setNewRoute({ ...newRoute, fare: e.target.value })}
                      style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                      className="w-full p-2.5 rounded-xl text-sm border outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="admin-route-start" className="text-xs font-semibold block mb-1">Start Time</label>
                    <input
                      id="admin-route-start"
                      type="time"
                      value={newRoute.start}
                      onChange={(e) => setNewRoute({ ...newRoute, start: e.target.value })}
                      style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                      className="w-full p-2.5 rounded-xl text-sm border outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-route-end" className="text-xs font-semibold block mb-1">End Time</label>
                    <input
                      id="admin-route-end"
                      type="time"
                      value={newRoute.end}
                      onChange={(e) => setNewRoute({ ...newRoute, end: e.target.value })}
                      style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                      className="w-full p-2.5 rounded-xl text-sm border outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="admin-route-first" className="text-xs font-semibold block mb-1">First Bus</label>
                    <input
                      id="admin-route-first"
                      type="time"
                      value={newRoute.firstBus}
                      onChange={(e) => setNewRoute({ ...newRoute, firstBus: e.target.value })}
                      style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                      className="w-full p-2 rounded-xl text-xs border outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-route-last" className="text-xs font-semibold block mb-1">Last Bus</label>
                    <input
                      id="admin-route-last"
                      type="time"
                      value={newRoute.lastBus}
                      onChange={(e) => setNewRoute({ ...newRoute, lastBus: e.target.value })}
                      style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                      className="w-full p-2 rounded-xl text-xs border outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-route-headway" className="text-xs font-semibold block mb-1">Headway</label>
                    <input
                      id="admin-route-headway"
                      type="number"
                      min={1}
                      max={120}
                      value={newRoute.headwayMinutes}
                      onChange={(e) => setNewRoute({ ...newRoute, headwayMinutes: e.target.value })}
                      style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                      className="w-full p-2 rounded-xl text-xs border outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="admin-route-distance" className="text-xs font-semibold block mb-1">Distance (km)</label>
                    <input
                      id="admin-route-distance"
                      type="number"
                      min={0.1}
                      step="0.1"
                      value={newRoute.distance}
                      onChange={(e) => setNewRoute({ ...newRoute, distance: e.target.value })}
                      style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                      className="w-full p-2.5 rounded-xl text-sm border outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-route-seats" className="text-xs font-semibold block mb-1">Seats</label>
                    <input
                      id="admin-route-seats"
                      type="number"
                      min={0}
                      max={120}
                      value={newRoute.seats}
                      onChange={(e) => setNewRoute({ ...newRoute, seats: e.target.value })}
                      style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                      className="w-full p-2.5 rounded-xl text-sm border outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-route-frequency" className="text-xs font-semibold block mb-1">Frequency</label>
                  <input
                    id="admin-route-frequency"
                    type="text"
                    value={newRoute.frequency}
                    onChange={(e) => setNewRoute({ ...newRoute, frequency: e.target.value })}
                    placeholder="Every 15 min"
                    style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                    className="w-full p-2.5 rounded-xl text-sm border outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingRoute}
                  style={{ background: theme.red, color: "white" }}
                  className="w-full py-3 rounded-xl font-bold text-sm shadow-lg hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
                >
                  {savingRoute ? "Saving Route..." : "Save Route"}
                </button>
              </form>
            </div>

            {/* Existing Routes List */}
            <div
              style={{
                background: theme.bg2,
                border: `1px solid ${theme.border}`,
              }}
              className="lg:col-span-2 p-6 rounded-2xl"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <h3 className="text-lg font-bold">Configured Routes ({filteredRoutes.length})</h3>
                <input
                  type="text"
                  placeholder="Filter routes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                  className="px-3.5 py-2 rounded-xl text-sm border outline-none w-full sm:w-64"
                />
              </div>

              {routesError && (
                <div
                  role="alert"
                  className="mb-4 p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-500 text-xs flex items-center justify-between gap-3"
                >
                  <span>{routesError}</span>
                  <button
                    type="button"
                    onClick={refreshRoutes}
                    className="px-3 py-1 rounded-lg bg-red-600 text-white font-bold cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {routesLoading && routes.length === 0 ? (
                  <div className="text-center py-10 text-xs" style={{ color: theme.textMuted }}>
                    Loading routes…
                  </div>
                ) : filteredRoutes.length === 0 ? (
                  <div className="text-center py-10 text-xs" style={{ color: theme.textMuted }}>
                    {routes.length === 0 ? "No routes configured yet." : `No routes matching "${searchTerm}".`}
                  </div>
                ) : (
                  filteredRoutes.map((r) => (
                    <div
                      key={r.id}
                      style={{
                        background: theme.bg3,
                        border: `1px solid ${theme.borderLight}`,
                      }}
                      className="p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          style={{ background: theme.redSoft, color: theme.red }}
                          className="min-w-12 h-12 px-2 rounded-xl font-black flex items-center justify-center text-base"
                        >
                          {r.code}
                        </div>
                        <div>
                          <div className="font-bold text-base">{r.title || `${r.from} → ${r.to}`}</div>
                          <div className="text-xs" style={{ color: theme.textMuted }}>
                            {r.type} · {r.distance} km · {r.seats ?? 0} seats · Stations: {Array.isArray(r.stations) ? r.stations.length : 0}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                        <div className="text-right">
                          <div className="font-extrabold text-emerald-500">₹{r.fare}</div>
                          <div className="text-xs" style={{ color: theme.textSub }}>
                            {r.firstBus && r.lastBus ? `${r.firstBus} – ${r.lastBus}` : r.duration}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={deletingRouteId === r.id}
                          onClick={() => handleDeleteRoute(r.id)}
                          style={{ color: "#ef4444" }}
                          className="p-2 rounded-lg hover:bg-red-500/10 disabled:opacity-50 transition cursor-pointer"
                          title="Delete Route"
                          aria-label={`Delete route ${r.code}`}
                        >
                          <FaTrash aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Issued Passes */}
        {activeTab === "passes" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Create Pass Form */}
            <div
              style={{
                background: theme.bg2,
                border: `1px solid ${theme.border}`,
              }}
              className="p-6 rounded-2xl h-fit"
            >
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <FaIdCard style={{ color: theme.sky }} /> Issue Direct Pass
              </h3>
              <form onSubmit={handleCreatePass} className="space-y-4">
                <div>
                  <label htmlFor="admin-pass-name" className="text-xs font-semibold block mb-1">Pass Holder Name *</label>
                  <input
                    id="admin-pass-name"
                    type="text"
                    required
                    placeholder="Full Name"
                    value={newPass.name}
                    onChange={(e) => setNewPass({ ...newPass, name: e.target.value })}
                    style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                    className="w-full p-2.5 rounded-xl text-sm border outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="admin-pass-type" className="text-xs font-semibold block mb-1">Pass Category</label>
                  <select
                    id="admin-pass-type"
                    value={newPass.type}
                    onChange={(e) => setNewPass({ ...newPass, type: e.target.value })}
                    style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                    className="w-full p-2.5 rounded-xl text-sm border outline-none"
                  >
                    <option value="Monthly Student">Monthly Student</option>
                    <option value="Monthly Senior Citizen">Monthly Senior Citizen</option>
                    <option value="Quarterly Commuter">Quarterly Commuter</option>
                    <option value="Annual All-Zone Pass">Annual All-Zone Pass</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="admin-pass-zone" className="text-xs font-semibold block mb-1">Zone</label>
                  <select
                    id="admin-pass-zone"
                    value={newPass.zone}
                    onChange={(e) => setNewPass({ ...newPass, zone: e.target.value })}
                    style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                    className="w-full p-2.5 rounded-xl text-sm border outline-none"
                  >
                    <option value="All Zones">All Zones</option>
                    <option value="Central Zone">Central Zone</option>
                    <option value="West Zone">West Zone</option>
                    <option value="East Zone">East Zone</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={issuingPass}
                  style={{ background: "#0ea5e9", color: "white" }}
                  className="w-full py-3 rounded-xl font-bold text-sm shadow-lg hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
                >
                  {issuingPass ? "Issuing Pass..." : "Issue Digital Pass"}
                </button>
              </form>
            </div>

            {/* Issued Passes List */}
            <div
              style={{
                background: theme.bg2,
                border: `1px solid ${theme.border}`,
              }}
              className="lg:col-span-2 p-6 rounded-2xl"
            >
              <h3 className="text-lg font-bold mb-4">Active Issued Passes ({activePassesList.length})</h3>

              {activePassesList.length === 0 ? (
                <div className="text-center py-12 text-sm" style={{ color: theme.textMuted }}>
                  No active passes issued yet.
                </div>
              ) : (
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                  {activePassesList.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        background: theme.bg3,
                        border: `1px solid ${theme.borderLight}`,
                      }}
                      className="p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          style={{ background: "rgba(14,165,233,0.15)", color: "#0ea5e9" }}
                          className="w-10 h-10 rounded-xl font-bold flex items-center justify-center text-sm"
                        >
                          <FaIdCard />
                        </div>
                        <div>
                          <div className="font-bold text-base">{p.name}</div>
                          <div className="text-xs font-mono" style={{ color: theme.sky }}>
                            ID: {p.id} · {p.type}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                        <div className="text-right text-xs">
                          <div className="font-bold text-emerald-500">{p.status}</div>
                          <div style={{ color: theme.textMuted }}>Exp: {p.expiry}</div>
                        </div>
                        <button
                          type="button"
                          disabled={busyPassId === p.id}
                          onClick={() => handleDeletePass(p.id)}
                          style={{ color: "#ef4444" }}
                          className="p-2 rounded-lg hover:bg-red-500/10 disabled:opacity-50 transition cursor-pointer"
                          title="Revoke Pass"
                          aria-label={`Revoke pass ${p.id}`}
                        >
                          <FaTrash aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {rejectedPassesList.length > 0 && (
                <div className="mt-8 pt-6 border-t space-y-3" style={{ borderColor: theme.borderLight }}>
                  <h4 className="text-sm font-extrabold uppercase tracking-wider text-red-500">
                    Rejected Applications ({rejectedPassesList.length})
                  </h4>
                  <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                    {rejectedPassesList.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          background: theme.bg3,
                          border: `1px solid ${theme.borderLight}`,
                        }}
                        className="p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-sm">{p.name}</div>
                          <div className="text-xs font-mono" style={{ color: theme.textMuted }}>
                            ID: {p.id} · {p.type}
                          </div>
                          {p.rejectionReason && (
                            <div className="text-xs text-red-500 mt-1">
                              Reason: {p.rejectionReason}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase bg-red-500/15 text-red-500">
                            Rejected
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeletePass(p.id)}
                            style={{ color: "#ef4444" }}
                            className="p-2 rounded-lg hover:bg-red-500/10 transition cursor-pointer"
                            title="Delete Rejected Record"
                            aria-label={`Delete rejected pass ${p.id}`}
                          >
                            <FaTrash aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 5: Pass Verification Tool */}
        {activeTab === "verify" && (
          <div className="max-w-2xl mx-auto">
            <PassVerification embedded />
          </div>
        )}
      </div>

      {/* Document Modal Preview */}
      {selectedDocPreview && (
        <div
          onClick={() => setSelectedDocPreview(null)}
          style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(6px)" }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="doc-preview-title"
            onClick={(e) => e.stopPropagation()}
            style={{ background: theme.bg2, border: `1px solid ${theme.border}`, color: theme.text }}
            className="w-full max-w-lg rounded-3xl p-6 space-y-4 shadow-2xl relative"
          >
            <button
              type="button"
              onClick={() => setSelectedDocPreview(null)}
              style={{ color: theme.textMuted }}
              className="absolute top-4 right-4 text-xl hover:text-red-500 cursor-pointer"
              aria-label="Close document preview"
            >
              ✕
            </button>

            <h3 id="doc-preview-title" className="text-lg font-bold">Document Proof Inspection</h3>
            <div className="text-xs" style={{ color: theme.textMuted }}>
              Applicant: <span className="font-bold" style={{ color: theme.text }}>{selectedDocPreview.name}</span> ({selectedDocPreview.documentType})
            </div>

            <div className="bg-black/40 p-2 rounded-2xl border flex items-center justify-center min-h-[220px]" style={{ borderColor: theme.borderLight }}>
              {!selectedDocPreview.documentUrl ? (
                <div className="text-xs text-slate-300">No document uploaded for this application.</div>
              ) : selectedDocPreview.documentUrl.startsWith("data:application/pdf") ? (
                <a
                  href={selectedDocPreview.documentUrl}
                  download={selectedDocPreview.documentName || "document.pdf"}
                  className="px-4 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-bold hover:opacity-90 transition"
                >
                  Download Uploaded PDF ({selectedDocPreview.documentName || "document.pdf"})
                </a>
              ) : (
                <img
                  src={selectedDocPreview.documentUrl}
                  alt={`Uploaded proof for ${selectedDocPreview.name}`}
                  className="max-h-[300px] object-contain rounded-lg"
                />
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const id = selectedDocPreview.id;
                  setSelectedDocPreview(null);
                  setRejectingPassId(id);
                }}
                style={{ border: "1px solid #ef4444", color: "#ef4444" }}
                className="flex-1 py-3 rounded-xl font-bold text-sm hover:bg-red-500/10 transition cursor-pointer flex items-center justify-center gap-2"
              >
                <FaCircleXmark aria-hidden="true" /> Reject
              </button>
              <button
                type="button"
                onClick={() => handleApprove(selectedDocPreview.id)}
                style={{ background: "#10b981", color: "white" }}
                className="flex-[2] py-3 rounded-xl font-extrabold text-sm hover:opacity-90 transition cursor-pointer flex items-center justify-center gap-2"
              >
                <FaCircleCheck aria-hidden="true" /> Approve &amp; Issue Pass
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
