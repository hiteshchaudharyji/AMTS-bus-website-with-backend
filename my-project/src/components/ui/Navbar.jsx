import React, { useState, useEffect, useRef } from "react";
import { NavLink, Link } from "react-router-dom";
import {
  FaBus,
  FaTicket,
  FaMapLocationDot,
  FaMoon,
  FaSun,
  FaUser,
  FaRightFromBracket,
  FaShieldHalved,
  FaRoute,
  FaClock,
  FaIdCard,
  FaBars,
  FaXmark,
} from "react-icons/fa6";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";

const NAV_ITEMS = [
  { id: "home", label: "Home", to: "/", icon: FaBus, end: true },
  { id: "booking", label: "Ticket Booking", to: "/ticket-booking", icon: FaTicket },
  { id: "tracking", label: "Live Tracking", to: "/live-tracking", icon: FaMapLocationDot },
  { id: "routes", label: "Routes", to: "/bus-routes", icon: FaRoute },
  { id: "timetable", label: "Time Table", to: "/time-table", icon: FaClock },
  { id: "status", label: "Pass Status", to: "/pass-status", icon: FaIdCard },
  { id: "apply", label: "Apply Pass", to: "/apply-pass", icon: FaTicket },
];

const Navbar = () => {
  const theme = useTheme();
  const { user, openAuthModal, logout, isAdmin } = useAuth();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userDropdown, setUserDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close mobile menu and dropdown on Escape
  useEffect(() => {
    if (!mobileOpen && !userDropdown) return;
    const handleKey = (e) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setUserDropdown(false);
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [mobileOpen, userDropdown]);

  // Lock body scroll while mobile drawer is open (restoring previous overflow)
  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  // Close user dropdown on outside click
  useEffect(() => {
    if (!userDropdown) return;
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setUserDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [userDropdown]);

  const userInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";
  const displayName = user?.name?.trim() || "Passenger";

  return (
    <>
      <nav
        aria-label="Primary navigation"
        style={{
          background: scrolled
            ? theme.isDark
              ? "rgba(5,5,8,0.96)"
              : "rgba(255,255,255,0.96)"
            : theme.isDark
            ? "rgba(10,10,14,0.92)"
            : "rgba(248,249,250,0.92)",
          borderBottom: `1px solid ${scrolled ? theme.border : theme.borderLight}`,
          backdropFilter: "blur(14px)",
          transition: "background-color 0.25s ease, border-color 0.25s ease",
        }}
        className="sticky top-0 z-50 w-full"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex justify-between items-center gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group flex-shrink-0">
            <div
              style={{
                background: "linear-gradient(135deg, #C8102E, #E8192E)",
                boxShadow: "0 6px 14px rgba(200,16,46,0.28)",
              }}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-white transition-transform duration-300 group-hover:scale-105"
              aria-hidden="true"
            >
              <FaBus />
            </div>
            <div>
              <span style={{ color: theme.text }} className="font-black tracking-wider text-base block leading-none">
                AMTS
              </span>
              <span className="text-[11px] font-medium block leading-tight" style={{ color: theme.red }}>
                Ahmedabad Transit
              </span>
            </div>
          </Link>

          {/* Desktop Links */}
          <ul className="hidden lg:flex items-center gap-1 text-sm">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.id}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    style={({ isActive }) => ({
                      color: isActive ? theme.red : theme.textMuted,
                      background: isActive ? theme.redSoft : "transparent",
                    })}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg font-semibold transition-colors hover:text-red-500 whitespace-nowrap"
                  >
                    <Icon size={13} aria-hidden="true" /> {item.label}
                  </NavLink>
                </li>
              );
            })}
          </ul>

          {/* Controls */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            {user ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setUserDropdown((prev) => !prev)}
                  aria-expanded={userDropdown}
                  aria-haspopup="menu"
                  style={{
                    background: theme.bg3,
                    border: `1px solid ${theme.borderLight}`,
                    color: theme.text,
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer hover:border-red-500 transition"
                >
                  <span
                    className="w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center font-black text-[10px]"
                    aria-hidden="true"
                  >
                    {userInitial}
                  </span>
                  <span className="hidden sm:inline max-w-[120px] truncate">{displayName}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                      isAdmin ? "bg-amber-500 text-black" : "bg-sky-500/20 text-sky-400"
                    }`}
                  >
                    {user.role || "USER"}
                  </span>
                </button>

                {userDropdown && (
                  <div
                    role="menu"
                    style={{
                      background: theme.bg2,
                      border: `1px solid ${theme.border}`,
                      color: theme.text,
                      boxShadow: theme.shadowLg,
                    }}
                    className="absolute right-0 mt-2 w-52 rounded-2xl p-2 space-y-1 text-xs z-50"
                  >
                    <div className="p-2 border-b text-[11px]" style={{ borderColor: theme.borderLight }}>
                      <div className="font-bold truncate">{displayName}</div>
                      <div style={{ color: theme.textMuted }} className="truncate">
                        {user.email}
                      </div>
                    </div>

                    {isAdmin && (
                      <Link
                        role="menuitem"
                        to="/admin"
                        onClick={() => setUserDropdown(false)}
                        className="p-2 rounded-xl flex items-center gap-2 font-bold text-amber-500 hover:bg-amber-500/10 transition"
                      >
                        <FaShieldHalved aria-hidden="true" /> Admin Dashboard
                      </Link>
                    )}

                    <Link
                      role="menuitem"
                      to="/pass-status"
                      onClick={() => setUserDropdown(false)}
                      className="p-2 rounded-xl flex items-center gap-2 font-semibold hover:bg-red-500/10 transition"
                    >
                      <FaIdCard aria-hidden="true" /> My Pass Status
                    </Link>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        logout();
                        setUserDropdown(false);
                      }}
                      className="w-full text-left p-2 rounded-xl flex items-center gap-2 font-bold text-red-500 hover:bg-red-500/10 transition cursor-pointer"
                    >
                      <FaRightFromBracket aria-hidden="true" /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                style={{ background: theme.red, color: "#ffffff" }}
                className="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-md hover:opacity-90 transition cursor-pointer whitespace-nowrap"
              >
                <FaUser aria-hidden="true" /> <span className="hidden sm:inline">Sign In</span>
                <span className="sm:hidden">Login</span>
              </button>
            )}

            <button
              type="button"
              onClick={theme.toggleTheme}
              style={{
                background: theme.redSoft,
                color: theme.red,
                border: `1px solid ${theme.border}`,
              }}
              className="hidden md:flex items-center justify-center w-9 h-9 rounded-lg hover:opacity-85 transition cursor-pointer"
              aria-label={theme.isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={theme.isDark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme.isDark ? <FaSun size={14} aria-hidden="true" /> : <FaMoon size={14} aria-hidden="true" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              style={{ color: theme.text, border: `1px solid ${theme.borderLight}` }}
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
            >
              {mobileOpen ? <FaXmark size={18} aria-hidden="true" /> : <FaBars size={16} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Navigation Drawer */}
      <div
        id="mobile-nav-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        aria-hidden={!mobileOpen}
        style={{
          background: theme.bg,
          color: theme.text,
          borderLeft: `1px solid ${theme.borderLight}`,
          transform: mobileOpen ? "translateX(0)" : "translateX(100%)",
          transition: "transform 0.28s cubic-bezier(0.4, 0, 0.2, 1)",
          visibility: mobileOpen ? "visible" : "hidden",
        }}
        className="fixed top-0 right-0 w-full max-w-xs h-full z-[60] p-6 lg:hidden overflow-y-auto shadow-2xl"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 style={{ color: theme.text }} className="font-bold text-lg">
            Navigation
          </h2>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            style={{ color: theme.text }}
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-red-500/10 cursor-pointer"
            aria-label="Close navigation menu"
          >
            <FaXmark size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.id}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                style={({ isActive }) => ({
                  color: isActive ? theme.red : theme.textMuted,
                  background: isActive ? theme.redSoft : "transparent",
                })}
                className="transition flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold hover:bg-red-500/10"
              >
                <Icon size={16} aria-hidden="true" /> {item.label}
              </NavLink>
            );
          })}

          {isAdmin && (
            <NavLink
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="transition flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-amber-500 hover:bg-amber-500/10"
            >
              <FaShieldHalved size={16} aria-hidden="true" /> Admin Dashboard
            </NavLink>
          )}

          <div style={{ borderTop: `1px solid ${theme.borderLight}` }} className="pt-4 mt-4 space-y-3">
            {!user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal();
                }}
                style={{ background: theme.red, color: "#ffffff" }}
                className="w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <FaUser aria-hidden="true" /> Sign In / Register
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                }}
                className="w-full py-3 rounded-xl font-bold text-sm bg-red-500/10 text-red-500 border border-red-500/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                <FaRightFromBracket aria-hidden="true" /> Sign Out ({displayName})
              </button>
            )}

            <button
              type="button"
              onClick={theme.toggleTheme}
              style={{
                background: theme.redSoft,
                color: theme.red,
                border: `1px solid ${theme.border}`,
              }}
              className="w-full py-3 rounded-xl flex items-center justify-center gap-2 font-semibold text-sm cursor-pointer"
            >
              {theme.isDark ? <FaSun size={15} aria-hidden="true" /> : <FaMoon size={15} aria-hidden="true" />}
              <span>{theme.isDark ? "Light Mode" : "Dark Mode"}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Navbar;
