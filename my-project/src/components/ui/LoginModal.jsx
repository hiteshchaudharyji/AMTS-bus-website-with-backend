import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import {
  FaUser,
  FaLock,
  FaEnvelope,
  FaPhone,
  FaShieldHalved,
  FaArrowRight,
  FaXmark,
} from "react-icons/fa6";

const EMPTY_FIELDS = {
  name: "",
  email: "",
  password: "",
  phone: "",
};

export default function LoginModal() {
  const theme = useTheme();
  const { isAuthModalOpen, closeAuthModal, login, signup, logout } = useAuth();

  const [mode, setMode] = useState("signin");
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleClose = useCallback(() => {
    setError("");
    setFields(EMPTY_FIELDS);
    closeAuthModal();
  }, [closeAuthModal]);

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isAuthModalOpen, handleClose]);

  const setField = (key) => (e) => setFields((f) => ({ ...f, [key]: e.target.value }));

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setFields(EMPTY_FIELDS);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "signin") {
        if (!fields.email.trim() || !fields.password) {
          setError("Please enter your registered email and password.");
          return;
        }
        const res = await login(fields.email, fields.password);
        if (!res.success) {
          setError(res.error || "Invalid email or password.");
          return;
        }
        setFields(EMPTY_FIELDS);
      } else if (mode === "signup") {
        if (!fields.name.trim() || !fields.email.trim() || !fields.password) {
          setError("Please fill in required fields (Name, Email, Password).");
          return;
        }
        if (fields.password.length < 8) {
          setError("Password must be at least 8 characters.");
          return;
        }
        const res = await signup(fields.name, fields.email, fields.password, fields.phone);
        if (!res.success) {
          setError(res.error || "Registration failed.");
          return;
        }
        setFields(EMPTY_FIELDS);
      } else if (mode === "admin") {
        if (!fields.email.trim() || !fields.password) {
          setError("Please enter Admin credentials.");
          return;
        }
        const res = await login(fields.email, fields.password);
        if (!res.success) {
          setError(res.error || "Admin authentication failed.");
          return;
        }
        if (res.user?.role !== "ADMIN") {
          logout();
          setError("Admin authentication failed. This account does not have ADMIN privileges.");
          return;
        }
        setFields(EMPTY_FIELDS);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isAuthModalOpen && (
        <motion.div
          key="auth-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={handleClose}
          style={{ background: "rgba(0,0,0,0.78)", backdropFilter: "blur(8px)" }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 12 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              background: theme.bg2,
              border: `1px solid ${theme.border}`,
              boxShadow: theme.shadowLg,
              color: theme.text,
            }}
            className="w-full max-w-md rounded-3xl p-6 md:p-8 space-y-6 relative overflow-hidden"
          >
            <button
              type="button"
              onClick={handleClose}
              style={{ color: theme.textMuted }}
              className="absolute top-4 right-4 w-9 h-9 rounded-lg flex items-center justify-center hover:bg-red-500/10 hover:text-red-500 transition cursor-pointer"
              aria-label="Close login modal"
            >
              <FaXmark size={18} aria-hidden="true" />
            </button>

            <div className="text-center space-y-1">
              <div
                style={{ background: theme.redSoft, color: theme.red }}
                className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-xl font-bold mb-2 shadow-md"
                aria-hidden="true"
              >
                {mode === "admin" ? <FaShieldHalved /> : <FaUser />}
              </div>
              <h2 id="auth-modal-title" className="text-2xl font-black">
                {mode === "signin"
                  ? "Passenger Sign In"
                  : mode === "signup"
                  ? "Create AMTS Account"
                  : "Admin Security Portal"}
              </h2>
              <p className="text-xs" style={{ color: theme.textMuted }}>
                {mode === "admin"
                  ? "Restricted portal for AMTS Pass Approval Officers"
                  : "Sign in to manage your digital passes & bookings"}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Authentication mode"
              style={{ background: theme.bg3, border: `1px solid ${theme.borderLight}` }}
              className="p-1 rounded-xl flex gap-1 text-xs font-bold"
            >
              {[
                { id: "signin", label: "Sign In", activeClass: "bg-red-600 text-white shadow-md" },
                { id: "signup", label: "Register", activeClass: "bg-red-600 text-white shadow-md" },
                { id: "admin", label: "Admin", activeClass: "bg-amber-500 text-black shadow-md" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={mode === tab.id}
                  onClick={() => switchMode(tab.id)}
                  className={`flex-1 py-2 rounded-lg transition cursor-pointer ${
                    mode === tab.id
                      ? tab.activeClass
                      : tab.id === "admin"
                      ? "text-amber-500"
                      : "text-slate-400"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl text-xs font-semibold bg-red-500/10 border border-red-500/30 text-red-500"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <div>
                  <label htmlFor="auth-name" className="text-xs font-semibold block mb-1">
                    Full Name *
                  </label>
                  <div
                    style={{ background: theme.bg3, borderColor: theme.borderLight }}
                    className="flex items-center px-3 rounded-xl border focus-within:border-red-500"
                  >
                    <FaUser className="text-slate-400 text-xs mr-2" aria-hidden="true" />
                    <input
                      id="auth-name"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Enter full name"
                      value={fields.name}
                      onChange={setField("name")}
                      style={{ color: theme.text }}
                      className="w-full py-2.5 text-xs outline-none bg-transparent"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="text-xs font-semibold block mb-1">
                  {mode === "admin" ? "Admin Email *" : "Email Address *"}
                </label>
                <div
                  style={{ background: theme.bg3, borderColor: theme.borderLight }}
                  className="flex items-center px-3 rounded-xl border focus-within:border-red-500"
                >
                  <FaEnvelope className="text-slate-400 text-xs mr-2" aria-hidden="true" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="your.email@example.com"
                    value={fields.email}
                    onChange={setField("email")}
                    style={{ color: theme.text }}
                    className="w-full py-2.5 text-xs outline-none bg-transparent"
                  />
                </div>
              </div>

              {mode === "signup" && (
                <div>
                  <label htmlFor="auth-phone" className="text-xs font-semibold block mb-1">
                    Mobile Phone Number
                  </label>
                  <div
                    style={{ background: theme.bg3, borderColor: theme.borderLight }}
                    className="flex items-center px-3 rounded-xl border focus-within:border-red-500"
                  >
                    <FaPhone className="text-slate-400 text-xs mr-2" aria-hidden="true" />
                    <input
                      id="auth-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+91 9876543210"
                      value={fields.phone}
                      onChange={setField("phone")}
                      style={{ color: theme.text }}
                      className="w-full py-2.5 text-xs outline-none bg-transparent"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-password" className="text-xs font-semibold block mb-1">
                  {mode === "admin" ? "Admin Password *" : "Password *"}
                </label>
                <div
                  style={{ background: theme.bg3, borderColor: theme.borderLight }}
                  className="flex items-center px-3 rounded-xl border focus-within:border-red-500"
                >
                  <FaLock className="text-slate-400 text-xs mr-2" aria-hidden="true" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={mode === "signup" ? 8 : undefined}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    placeholder={mode === "signup" ? "Minimum 8 characters" : "••••••••"}
                    value={fields.password}
                    onChange={setField("password")}
                    style={{ color: theme.text }}
                    className="w-full py-2.5 text-xs outline-none bg-transparent"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  background: mode === "admin" ? "#f59e0b" : theme.red,
                  color: mode === "admin" ? "#000000" : "#ffffff",
                }}
                className="w-full py-3.5 rounded-xl font-extrabold text-sm shadow-xl hover:opacity-90 disabled:opacity-60 transition cursor-pointer flex items-center justify-center gap-2"
              >
                {loading
                  ? "Authenticating..."
                  : mode === "signin"
                  ? "Sign In to Account"
                  : mode === "signup"
                  ? "Create Free Account"
                  : "Access Admin Portal"}{" "}
                <FaArrowRight aria-hidden="true" />
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
