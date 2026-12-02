import { useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";

// NEW: Android hardware back button inside the vendor APK. Without this the app simply closed.
// 1) the dashboard may use it to step back (tab -> welcome screen, login form -> landing)
// 2) otherwise go back one screen in the router
// 3) on the home screen a second press within 2 seconds is needed to exit
const showToast = (text) => {
  const old = document.querySelector(".backToast");
  if (old) old.remove();
  const el = document.createElement("div");
  el.className = "backToast";
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1800);
};

const BackButtonHandler = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const pathRef = useRef(location.pathname);
  const lastBackRef = useRef(0);
  pathRef.current = location.pathname;

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;

    const onBack = () => {
      const detail = { handled: false };
      window.dispatchEvent(new CustomEvent("yummy-back", { detail }));
      if (detail.handled) return;

      const idx = window.history.state && typeof window.history.state.idx === "number" ? window.history.state.idx : 0;
      if (idx > 0) {
        navigate(-1);
        return;
      }
      if (pathRef.current !== "/") {
        navigate("/", { replace: true });
        return;
      }
      const now = Date.now();
      if (now - lastBackRef.current < 2000) {
        CapApp.exitApp();
      } else {
        lastBackRef.current = now;
        showToast("Press back again to exit");
      }
    };

    let removed = false;
    let handle = null;
    // Promise.resolve(): addListener returns a Promise in current Capacitor versions but not in older ones
    Promise.resolve(CapApp.addListener("backButton", onBack))
      .then((h) => {
        if (removed) h?.remove?.();
        else handle = h;
      })
      .catch(() => {});

    return () => {
      removed = true;
      handle?.remove?.();
    };
  }, [navigate]);

  return null;
};

export default BackButtonHandler;
