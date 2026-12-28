import React from "react";
import { Outlet } from "react-router-dom";
import Header from "./Header";
import Navbar from "./Navbar";
import Footer from "./Footer";
import ErrorBoundary from "./ErrorBoundary";

const Layout = () => {
  return (
    <div className="flex flex-col min-h-screen w-full">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[2000] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-red-600 focus:text-white focus:font-bold focus:shadow-lg"
      >
        Skip to main content
      </a>

      <Header />
      <Navbar />

      <main id="main-content" tabIndex={-1} className="flex-1 w-full outline-none">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>

      <Footer />
    </div>
  );
};

export default Layout;
