import React from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { FaBus, FaRoute, FaHouse } from "react-icons/fa6";

export default function NotFound() {
  const theme = useTheme();

  return (
    <section
      style={{ background: theme.bg, color: theme.text }}
      className="min-h-[75vh] flex items-center justify-center px-6 py-20 text-center"
    >
      <div
        style={{
          background: theme.bg2,
          border: `1px solid ${theme.border}`,
          boxShadow: theme.shadowLg,
        }}
        className="max-w-md w-full p-8 md:p-12 rounded-3xl space-y-6"
      >
        <div
          style={{ background: theme.redSoft, color: theme.red }}
          className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-3xl"
          aria-hidden="true"
        >
          <FaBus />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-widest" style={{ color: theme.red }}>
            Error 404
          </p>
          <h1 className="text-3xl font-black">Route Not Found</h1>
          <p className="text-sm" style={{ color: theme.textMuted }}>
            The page you requested does not exist or may have been moved.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            to="/"
            style={{ background: theme.red, color: "#ffffff" }}
            className="px-5 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:opacity-90 transition"
          >
            <FaHouse aria-hidden="true" /> Back Home
          </Link>
          <Link
            to="/bus-routes"
            style={{
              background: theme.bg3,
              color: theme.text,
              border: `1px solid ${theme.borderLight}`,
            }}
            className="px-5 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:border-red-500 transition"
          >
            <FaRoute aria-hidden="true" /> View Routes
          </Link>
        </div>
      </div>
    </section>
  );
}
