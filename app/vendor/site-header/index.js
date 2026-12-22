// packages/site-header/src/layoutStudy.ts
import { useState } from "react";

// packages/site-header/src/entrance.ts
import { useEffect, useLayoutEffect } from "react";
var useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

// packages/site-header/src/layoutStudy.ts
var isLayout = (value) => typeof value === "string" && ["current", "lockup", "compact", "divided"].includes(value);
var governanceColors = { sage: "#687d71", green50: "rgb(58 94 60 / 50%)", green65: "rgb(58 94 60 / 65%)", green80: "rgb(58 94 60 / 80%)", secondary: "#737d7e", dark: "#252525", green: "#3a5e3c", coral: "#a84932", muted: "#596364", grey: "#7a7d77", signal: "#82f5ad" };
var isColor = (value) => typeof value === "string" && Object.prototype.hasOwnProperty.call(governanceColors, value);
var isTypeSize = (value) => typeof value === "string" && ["auto", "16", "18", "20", "22", "24"].includes(value);
function useHeaderLayout(explicit) {
  const [studyLayout, setStudyLayout] = useState("lockup");
  useBeforePaint(() => {
    const query = new URLSearchParams(window.location.search);
    const embeddedStudy = window.parent !== window && ["interfold-navbar-study", "governance-navbar-study"].includes(window.name);
    if (query.get("navbarStudy") !== "1" && !embeddedStudy)
      return;
    const read = (key) => {
      try {
        return embeddedStudy ? sessionStorage.getItem(key) : null;
      } catch {
        return null;
      }
    };
    const save = (key, value) => {
      try {
        if (embeddedStudy)
          sessionStorage.setItem(key, value);
      } catch {}
    };
    const initial = query.get("navbarLayout") ?? read("navbar-study-layout");
    if (isLayout(initial))
      setStudyLayout(initial);
    const applyColor = (color) => {
      document.documentElement.style.setProperty("--site-governance-ink", governanceColors[color]);
      save("navbar-study-color", color);
    };
    const initialColor = query.get("navbarColor") ?? read("navbar-study-color");
    if (isColor(initialColor))
      applyColor(initialColor);
    const applyTypeSize = (size) => {
      const root = document.documentElement;
      if (size === "auto") {
        root.style.removeProperty("--site-study-type-size");
        root.removeAttribute("data-navbar-type-size");
      } else {
        root.style.setProperty("--site-study-type-size", `${size}px`);
        root.setAttribute("data-navbar-type-size", size);
      }
      save("navbar-study-type-size", size);
    };
    const initialTypeSize = query.get("navbarTypeSize") ?? read("navbar-study-type-size");
    if (isTypeSize(initialTypeSize))
      applyTypeSize(initialTypeSize);
    let parentOrigin;
    try {
      parentOrigin = read("navbar-study-parent") ?? new URL(document.referrer).origin;
    } catch {
      return;
    }
    if (!["localhost", "127.0.0.1"].includes(new URL(parentOrigin).hostname))
      return;
    save("navbar-study-parent", parentOrigin);
    const receive = (event) => {
      if (event.source !== window.parent || event.origin !== parentOrigin)
        return;
      if (event.data?.type === "interfold:navbar-replay") {
        window.dispatchEvent(new Event("interfold:navbar-replay"));
        return;
      }
      if (event.data?.type !== "interfold:navbar-layout" || !isLayout(event.data.layout))
        return;
      setStudyLayout(event.data.layout);
      save("navbar-study-layout", event.data.layout);
      const url = new URL(window.location.href);
      url.searchParams.set("navbarLayout", event.data.layout);
      if (isColor(event.data.governanceColor)) {
        applyColor(event.data.governanceColor);
        url.searchParams.set("navbarColor", event.data.governanceColor);
      }
      if (isTypeSize(event.data.typeSize)) {
        applyTypeSize(event.data.typeSize);
        url.searchParams.set("navbarTypeSize", event.data.typeSize);
      }
      window.history.replaceState(window.history.state, "", url);
    };
    window.addEventListener("message", receive);
    window.parent.postMessage({ type: "interfold:navbar-ready" }, parentOrigin);
    return () => window.removeEventListener("message", receive);
  }, []);
  return explicit ?? studyLayout;
}

// packages/site-header/src/index.tsx
import { useRef as useRef4, useState as useState2 } from "react";

// packages/site-header/src/entranceRuntime.ts
function installHeaderEntranceRuntime() {
  const key = Symbol.for("interfold.header.entrance.runtime");
  const shared = window;
  if (shared[key])
    return shared[key];
  const runs = new WeakMap;
  const seen = new Set;
  function firstVisit(variant) {
    if (seen.has(variant))
      return false;
    seen.add(variant);
    try {
      const storageKey = `interfold:navbar-seen:${variant}`;
      const previous = sessionStorage.getItem(storageKey) === "1";
      sessionStorage.setItem(storageKey, "1");
      return !previous;
    } catch {
      return false;
    }
  }
  function prepare(header, replay = false) {
    const previous = runs.get(header);
    if (previous && !replay)
      return previous;
    previous?.dispose();
    const variant = header.dataset.variant || "responsive";
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const requested = replay || firstVisit(variant);
    const revision = requested && !preference.matches ? (previous?.revision || 0) + 1 : 0;
    const triggers = Array.from(document.querySelectorAll("[data-header-menu-trigger]")).filter((node) => node.dataset.headerMenuTrigger === variant);
    const timers = [];
    const cleanups = [];
    let disposed = false;
    const later = (callback, delay) => {
      const timer = setTimeout(() => {
        if (!disposed)
          callback();
      }, delay);
      timers.push(timer);
      return timer;
    };
    for (const node of [header, ...triggers]) {
      node.dataset.ready = "true";
      node.dataset.entrance = revision ? "playing" : "static";
    }
    if (replay && revision) {
      for (const node of [header, ...triggers]) {
        node.getAnimations({ subtree: true }).forEach((animation) => {
          if ("animationName" in animation && String(animation.animationName).startsWith("site-header-")) {
            animation.currentTime = 0;
            animation.play();
          }
        });
      }
    }
    const desktop = window.matchMedia("(min-width: 1280px)");
    const symbols = revision && variant !== "mobile" && desktop.matches ? header.querySelectorAll("[data-symbol-animated]") : [];
    for (const symbol of symbols) {
      const image = symbol.querySelector(".interfold-symbol-motion");
      if (!image)
        continue;
      let settled = false;
      let timeout;
      const restore = () => {
        settled = true;
        clearTimeout(timeout);
        symbol.classList.remove("interfold-symbol-pending", "interfold-symbol-playing");
        image.removeAttribute("href");
      };
      const loaded = () => {
        if (disposed || settled)
          return;
        clearTimeout(timeout);
        symbol.classList.add("interfold-symbol-playing");
        later(restore, 4010 / 3);
      };
      const stopOnMobile = () => {
        if (!desktop.matches)
          restore();
      };
      desktop.addEventListener("change", stopOnMobile);
      image.addEventListener("load", loaded);
      image.addEventListener("error", restore);
      cleanups.push(() => {
        desktop.removeEventListener("change", stopOnMobile);
        image.removeEventListener("load", loaded);
        image.removeEventListener("error", restore);
        restore();
      });
      symbol.classList.add("interfold-symbol-pending");
      later(() => {
        if (settled)
          return;
        if (!desktop.matches)
          return restore();
        image.setAttribute("href", `/brand/interfold-symbol-fold.svg${replay ? `?play=${Date.now()}` : ""}`);
        timeout = later(restore, 5000);
      }, 1100);
    }
    const dispose = () => {
      disposed = true;
      timers.forEach(clearTimeout);
      cleanups.forEach((cleanup) => cleanup());
      preference.removeEventListener("change", preferenceChanged);
    };
    const preferenceChanged = () => {
      if (!preference.matches)
        return;
      dispose();
      for (const node of [header, ...triggers])
        node.dataset.entrance = "static";
    };
    preference.addEventListener("change", preferenceChanged);
    const run = { revision, dispose };
    runs.set(header, run);
    return run;
  }
  const runtime = {
    prepare,
    prepareAll() {
      if (new URLSearchParams(location.search).get("navbarStudy") === "1" || ["interfold-navbar-study", "governance-navbar-study"].includes(window.name))
        return;
      document.querySelectorAll(".site-header-chrome").forEach((header) => prepare(header));
    },
    release(header) {
      queueMicrotask(() => {
        if (!header.isConnected)
          runs.get(header)?.dispose();
      });
    }
  };
  shared[key] = runtime;
  return runtime;
}
var HEADER_ENTRANCE_BOOTSTRAP = `(${installHeaderEntranceRuntime.toString()})().prepareAll();`;

// packages/site-header/src/brandLockup.ts
var LOCKUP = {
  width: 1000,
  height: 122,
  symbolWidth: 139.644,
  symbolTop: 2.67285,
  symbolHeight: 119.32715,
  wordmarkX: 188.021,
  wordmarkWidth: 811.979,
  wordmarkHeight: 115.99,
  baseline: 113.916
};
var LOCKUP_SYMBOL_PATH = "M133.928 8.39135L106.759 35.4935L79.5901 8.39135L77.2191 6.02619L74.8482 8.39135L62.4574 20.7517L47.6794 6.02619L45.3084 8.39135L30.5304 23.1331L15.7524 37.8748L0.990613 52.6004L0 53.5885V122L5.73257 116.281L32.9014 89.1793L60.0702 116.281L62.4411 118.647L64.8121 116.281L77.2029 103.921L89.5937 116.281L91.9647 118.647L94.3356 116.281L109.114 101.54L123.892 86.7979L138.215 72.5098L139.644 71.0842V2.67285L133.911 8.39135H133.928ZM111.517 40.24L132.953 18.8564V61.6236L111.517 40.24ZM104.388 42.6051L106.759 44.9703L131.557 69.7072L131.102 70.1608L121.521 79.7187L109.13 67.3583L67.1831 25.5144L77.2029 15.5192L104.372 42.6213L104.388 42.6051ZM77.2191 94.4442L37.6433 54.9655L47.6631 44.9703L87.2389 84.449L77.2191 94.4442ZM32.9014 79.7025L8.10354 54.9655L18.1234 44.9703L30.5141 57.3307L72.4609 99.1745L62.4411 109.17L32.9014 79.7025ZM91.9971 79.7025L52.4213 40.2238L62.4411 30.2286L102.017 69.7072L91.9971 79.7025ZM106.759 74.4538L116.779 84.449L106.759 94.4442L96.7391 84.449L106.759 74.4538ZM47.6794 15.503L57.6992 25.4982L47.6794 35.4935L37.6595 25.4982L47.6794 15.503ZM32.9014 30.2448L42.9212 40.24L32.9014 50.2352L22.8815 40.24L32.9014 30.2448ZM6.70694 105.833V63.0654L9.97109 66.3215L28.1432 84.449L6.70694 105.833ZM81.9611 99.1907L91.9809 89.1955L102.001 99.1907L91.9809 109.186L81.9611 99.1907Z";
var LOCKUP_WORDMARK_PATHS = [
  "M952.142 115.698C935.74 115.698 922.895 102.285 922.895 82.1C922.895 59.8416 939.443 44.0793 959.823 44.0793C966.027 44.0793 971.792 45.5535 975.933 47.7566V19.4558C975.933 14.1422 973.27 12.3765 963.526 14.1422V8.24555L988.632 1.61987V98.1539C988.632 102.722 991.296 105.087 1000.02 103.467V108.619L976.371 115.99V101.702C971.207 109.947 962.34 115.698 952.142 115.698ZM935.594 78.7143C935.594 94.0392 945.045 105.395 957.761 105.395C965.881 105.395 972.539 100.827 975.933 94.347V65.4629C975.933 55.7431 968.69 50.7212 959.823 50.7212C945.5 50.7212 935.594 62.8062 935.594 78.7305V78.7143Z",
  "M883.107 113.932V107.307H894.182V19.4558C894.182 14.1422 891.519 12.3765 881.775 14.1422V8.24555L906.898 1.61987V107.291H917.973V113.916H883.107V113.932Z",
  "M843.824 115.698C824.921 115.698 809.396 101.848 809.396 79.735C809.396 57.6224 824.905 44.0632 843.824 44.0632C862.743 44.0632 878.252 57.6224 878.252 79.735C878.252 101.848 862.743 115.698 843.824 115.698ZM843.824 108.911C856.085 108.911 864.66 97.5709 864.66 79.735C864.66 61.8991 856.085 50.8509 843.824 50.8509C831.563 50.8509 822.989 61.8991 822.989 79.735C822.989 97.5709 831.563 108.911 843.824 108.911Z",
  "M760.093 113.916V107.291H772.793V53.945H759.639V45.8452H772.793V37.2917C772.793 14.5959 790.38 0 810.615 0C812.677 0 814.61 0.145797 816.38 0.437392V13.9965C811.216 11.3398 806.035 10.1572 801.456 10.1572C791.111 10.1572 785.508 16.4913 785.508 28.4305V45.829H806.49L804.265 53.9288H785.508V107.274H798.809V113.9H760.11L760.093 113.916Z",
  "M704.635 113.933V107.307H715.272V61.0244C715.272 56.456 712.609 54.0909 704.051 55.7109V50.5593L727.533 43.1885V63.3733C730.489 53.7993 740.233 43.4801 754.718 43.7717V58.2218C753.24 57.7844 751.178 57.4928 748.807 57.4928C739.648 57.4928 731.82 61.9153 727.972 70.161V107.307H742.896V113.933H704.635Z",
  "M667.202 115.698C650.069 115.698 636.33 102.884 636.33 81.8085C636.33 59.5501 650.507 44.0793 669.572 44.0793C684.935 44.0793 696.758 53.9612 696.904 73.5466L648.006 73.255C647.86 74.4376 647.86 75.3124 647.86 76.495C647.86 91.0909 656.272 104.051 670.904 104.051C679.024 104.051 687.16 99.4824 690.408 92.1115H696.757C692.178 108.036 680.648 115.698 667.202 115.698ZM648.883 67.5041L682.564 67.0667C682.126 57.0391 676.945 50.9966 667.932 50.9966C658.919 50.9966 651.53 57.1849 648.867 67.5041H648.883Z",
  "M612.184 115.698C603.024 115.698 596.529 110.693 596.529 100.519V53.945H582.043V45.8451H596.529V28.1551L609.082 22.8416V45.8289H630.502L628.147 53.9288H609.082V97.8462C609.082 102.998 611.745 105.509 616.032 105.509C620.027 105.509 624.298 102.706 625.939 97.992H631.996C628.894 110.514 621.213 115.682 612.2 115.682L612.184 115.698Z",
  "M548.085 113.933V107.307H558.868V67.6662C558.868 58.6754 553.395 53.5239 545.276 53.5239C538.179 53.5239 530.644 57.2012 526.665 64.5721V107.307H537.448V113.933H503.329V107.307H513.966V61.0244C513.966 56.8934 511.302 54.5445 502.744 56.1644V50.5593L526.681 43.1885V56.8934C531.553 49.5226 541.005 44.0795 550.472 44.0795C562.879 44.0795 571.6 52.0335 571.6 65.5927V107.307H582.091V113.933H548.117H548.085Z",
  "M453.928 113.932V106.562H467.52V18.1436H453.928V10.7727H494.705V18.1436H481.113V106.562H494.705V113.932H453.928Z",
  "M388.19 115.698C371.057 115.698 357.318 102.884 357.318 81.8085C357.318 59.5501 371.496 44.0793 390.561 44.0793C405.923 44.0793 417.746 53.9612 417.892 73.5466L368.995 73.255C368.848 74.4376 368.848 75.3124 368.848 76.495C368.848 91.0909 377.277 104.051 391.892 104.051C400.012 104.051 408.148 99.4824 411.396 92.1115H417.746C413.166 108.036 401.636 115.698 388.206 115.698H388.19ZM369.872 67.5041L403.552 67.0667C403.114 57.0391 397.934 50.9966 388.921 50.9966C379.908 50.9966 372.519 57.1849 369.855 67.5041H369.872Z",
  "M209.295 113.916V106.545H227.175V18.1275H217.269C199.681 18.1275 194.517 25.2067 194.517 40.8233H188.021V10.7566H274.448L297.346 4.71411V56.8772C302.218 49.5063 311.67 44.0632 321.137 44.0632C333.544 44.0632 342.265 52.0173 342.265 65.5764V107.291H352.756V113.916H318.782V107.291H329.566V67.65C329.566 58.6591 324.093 53.5076 315.973 53.5076C308.876 53.5076 301.341 57.185 297.362 64.5558V107.291H308.146V113.916H273.864V107.291H284.647V18.1275H240.768V106.545H258.794V113.916H209.295Z"
];

// packages/site-header/src/wordmark.tsx
import { jsx, jsxs } from "react/jsx-runtime";
var WORDMARK_SCALE = 120.421 / LOCKUP.wordmarkWidth;
var GOVERNANCE_ROW = LOCKUP.wordmarkHeight + 24;
var GOVERNANCE_WIDTH = (237 - 124.7) / WORDMARK_SCALE;
function HeaderWordmark({ governance = false }) {
  return /* @__PURE__ */ jsxs("svg", {
    className: "site-header-wordmark",
    "data-governance": governance || undefined,
    viewBox: `${LOCKUP.wordmarkX} 0 ${governance ? 237 / WORDMARK_SCALE : LOCKUP.wordmarkWidth} ${LOCKUP.wordmarkHeight}`,
    preserveAspectRatio: governance ? "xMaxYMin slice" : "xMinYMin meet",
    fill: "currentColor",
    "aria-hidden": "true",
    focusable: "false",
    children: [
      LOCKUP_WORDMARK_PATHS.map((d, index) => /* @__PURE__ */ jsx("path", {
        d
      }, index)),
      governance && /* @__PURE__ */ jsx("svg", {
        x: LOCKUP.wordmarkX + 124.7 / WORDMARK_SCALE - 6,
        y: -12,
        width: GOVERNANCE_WIDTH + 12,
        height: GOVERNANCE_ROW,
        viewBox: `-6 -12 ${GOVERNANCE_WIDTH + 12} ${GOVERNANCE_ROW}`,
        overflow: "hidden",
        className: "site-header-governance-window",
        children: /* @__PURE__ */ jsx("g", {
          className: "interfold-arrow-slide__track site-header-governance-track",
          style: { "--interfold-roll-offset": `-${GOVERNANCE_ROW}px` },
          children: [0, GOVERNANCE_ROW].map((offset) => /* @__PURE__ */ jsx("text", {
            x: 0,
            y: LOCKUP.baseline + offset,
            className: "site-header-governance",
            fontSize: 22 / WORDMARK_SCALE,
            letterSpacing: -0.66 / WORDMARK_SCALE,
            children: "Governance"
          }, offset))
        })
      })
    ]
  });
}

// packages/site-header/src/symbol.tsx
import { jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
var INTERFOLD_OUTLINE_RATIO = 48.1079 / 1000;
var INTERFOLD_SYMBOL_ASPECT_RATIO = 1000 / 844;
function InterfoldSymbol({ className = "", animated = false, lockup = false }) {
  return /* @__PURE__ */ jsxs2("svg", {
    className: `interfold-symbol ${className}`,
    "data-symbol-animated": animated || undefined,
    suppressHydrationWarning: true,
    fill: "none",
    preserveAspectRatio: "xMidYMid meet",
    viewBox: lockup ? `0 0 ${LOCKUP.symbolWidth} ${LOCKUP.height}` : "0 0 1000 844",
    children: [
      lockup ? /* @__PURE__ */ jsx2("path", {
        className: "interfold-symbol-rest",
        d: LOCKUP_SYMBOL_PATH,
        fill: "currentColor"
      }) : /* @__PURE__ */ jsx2("path", {
        className: "interfold-symbol-rest",
        d: "M764.414 232.163L552.883 23.7045L447.117 127.934L341.351 23.7045L0 360.097V369.911V786.827V844L235.586 611.837L447.117 820.296L552.883 716.066L658.649 820.296L1000 483.903V0L764.414 232.163ZM764.414 299.149L941.934 474.089L870.18 544.8L481.13 161.452L552.883 90.7413L764.414 299.2V299.149ZM730.453 474.14L658.7 544.851L375.364 265.631L447.117 194.92L730.453 474.14ZM624.687 578.369L552.934 649.08L269.649 369.86L341.402 299.149L624.738 578.369H624.687ZM235.586 194.92L307.339 265.631L235.586 336.342L163.832 265.631L235.586 194.92ZM764.414 507.658L836.168 578.369L764.414 649.08L692.661 578.369L764.414 507.658ZM341.351 232.163L269.598 161.452L341.351 90.7413L413.105 161.452L341.351 232.163ZM48.1079 427.083L201.624 578.369L48.1079 729.655V427.133V427.083ZM235.586 544.851L58.0665 369.911L129.82 299.2L518.921 682.649L447.168 753.359L235.637 544.901L235.586 544.851ZM658.649 611.887L730.402 682.598L658.649 753.309L586.896 682.598L658.649 611.887ZM951.943 416.917L798.427 265.631L951.943 114.345V416.917Z",
        fill: "currentColor"
      }),
      animated && /* @__PURE__ */ jsx2("image", {
        className: "interfold-symbol-motion",
        y: lockup ? LOCKUP.symbolTop : 0,
        width: lockup ? LOCKUP.symbolWidth : 1000,
        height: lockup ? LOCKUP.symbolHeight : 844,
        preserveAspectRatio: lockup ? "none" : "xMidYMid meet",
        suppressHydrationWarning: true
      })
    ]
  });
}

// packages/site-header/src/menuButton.tsx
import { jsx as jsx3, jsxs as jsxs3 } from "react/jsx-runtime";
function SiteHeaderMenuButton({ open, onOpenChange, variant = "responsive", className = "", id, action }) {
  return /* @__PURE__ */ jsxs3("div", {
    id,
    className: `site-header-menu-trigger interfold-mobile-menu-trigger ${className}`,
    "data-header-menu-trigger": variant,
    "data-ready": "false",
    suppressHydrationWarning: true,
    children: [
      action && /* @__PURE__ */ jsx3("div", {
        className: "site-header-menu-action",
        "data-menu-open": open,
        children: action
      }),
      /* @__PURE__ */ jsx3("button", {
        type: "button",
        className: "hamburger-react",
        "aria-label": open ? "Close menu" : "Open menu",
        "aria-expanded": open,
        onClick: () => onOpenChange(!open)
      })
    ]
  });
}
// packages/site-header/src/footer.tsx
import { useEffect as useEffect3, useRef as useRef2 } from "react";

// packages/site-header/src/signup.tsx
import { useEffect as useEffect2, useRef } from "react";
import { jsx as jsx4, jsxs as jsxs4 } from "react/jsx-runtime";
var GHOST_SIGNUP_SCRIPT = "https://cdn.jsdelivr.net/ghost/signup-form@~0.3/umd/signup-form.min.js";
var GHOST_SITE = "https://blog.theinterfold.com/";
var GHOST_FORM_BACKGROUND = "#f2fff7";
var GHOST_FORM_BUTTON = "#82f5ad";
var GHOST_FORM_BUTTON_TEXT = "#121718";
var GHOST_FORM_TEXT = "#3a5e3c";
var GHOST_FRAME_STYLE_ID = "interfold-ghost-signup-color-style";
var retainedEmbed;
var mountedEmbeds = new WeakSet;
var GHOST_FRAME_COLOR_STYLES = `
  html,
  body {
    background: transparent !important;
  }

  form,
  .gh-signup-form,
  .gh-form,
  input,
  input[type="email"] {
    background: ${GHOST_FORM_BACKGROUND} !important;
    color: ${GHOST_FORM_TEXT} !important;
  }

  input::placeholder {
    color: #687d71 !important;
    opacity: 0.72 !important;
  }

  button,
  button[type="submit"] {
    background: ${GHOST_FORM_BUTTON} !important;
    color: ${GHOST_FORM_BUTTON_TEXT} !important;
  }
`;
function GhostSignupForm({ className = "", label = "Updates" }) {
  const embedRef = useRef(null);
  useEffect2(() => {
    const mount = embedRef.current;
    if (!mount) {
      return;
    }
    const embed = retainedEmbed && !mountedEmbeds.has(retainedEmbed) ? retainedEmbed : document.createElement("div");
    mountedEmbeds.add(embed);
    retainedEmbed = embed;
    mount.appendChild(embed);
    let active = true;
    let listeningFrame = null;
    const animationFrames = new Set;
    const styleGhostFrame = () => {
      if (!active)
        return;
      const iframe = embed.querySelector("iframe");
      if (!iframe) {
        return;
      }
      iframe.style.background = "transparent";
      iframe.style.border = "0";
      iframe.style.display = "block";
      iframe.style.minHeight = "58px";
      iframe.style.width = "100%";
      if (listeningFrame !== iframe) {
        listeningFrame?.removeEventListener("load", styleGhostFrame);
        listeningFrame = iframe;
        iframe.addEventListener("load", styleGhostFrame);
      }
      try {
        const frameDocument = iframe.contentDocument ?? iframe.contentWindow?.document;
        if (!frameDocument?.head) {
          return;
        }
        if (!frameDocument.getElementById(GHOST_FRAME_STYLE_ID)) {
          const style = frameDocument.createElement("style");
          style.id = GHOST_FRAME_STYLE_ID;
          style.textContent = GHOST_FRAME_COLOR_STYLES;
          frameDocument.head.appendChild(style);
        }
      } catch {}
    };
    const observer = new MutationObserver(styleGhostFrame);
    observer.observe(embed, { childList: true, subtree: true });
    if (!embed.querySelector("script")) {
      const script = document.createElement("script");
      script.async = true;
      script.src = GHOST_SIGNUP_SCRIPT;
      script.dataset.backgroundColor = GHOST_FORM_BACKGROUND;
      script.dataset.buttonColor = GHOST_FORM_BUTTON;
      script.dataset.buttonText = "Subscribe";
      script.dataset.buttonTextColor = GHOST_FORM_BUTTON_TEXT;
      script.dataset.placeholder = "Your email address";
      script.dataset.site = GHOST_SITE;
      script.dataset.textColor = GHOST_FORM_TEXT;
      script.dataset.locale = "en";
      embed.appendChild(script);
    }
    const scheduleRestyle = () => {
      if (!active)
        return;
      const frame = window.requestAnimationFrame(() => {
        animationFrames.delete(frame);
        styleGhostFrame();
      });
      animationFrames.add(frame);
    };
    const retryDelays = [0, 120, 400, 1000, 2000];
    const retryTimers = retryDelays.map((delay) => window.setTimeout(styleGhostFrame, delay));
    document.addEventListener("visibilitychange", scheduleRestyle);
    window.addEventListener("focus", scheduleRestyle);
    scheduleRestyle();
    return () => {
      active = false;
      retryTimers.forEach((timer) => window.clearTimeout(timer));
      animationFrames.forEach((frame) => window.cancelAnimationFrame(frame));
      document.removeEventListener("visibilitychange", scheduleRestyle);
      window.removeEventListener("focus", scheduleRestyle);
      listeningFrame?.removeEventListener("load", styleGhostFrame);
      observer.disconnect();
      mountedEmbeds.delete(embed);
      retainedEmbed = embed;
      if (embed.parentElement === mount)
        embed.remove();
    };
  }, []);
  return /* @__PURE__ */ jsxs4("div", {
    className: `interfold-ghost-signup ${className}`,
    children: [
      /* @__PURE__ */ jsx4("p", {
        className: "site-footer-label interfold-ghost-signup__label",
        children: label
      }),
      /* @__PURE__ */ jsx4("div", {
        className: "interfold-ghost-signup__embed",
        ref: embedRef,
        style: { minHeight: 58, width: "100%" }
      })
    ]
  });
}

// packages/site-header/src/footerMotion.js
function mountFooterMotion(footer) {
  const brand = footer.querySelector(".footer-a__brand");
  const svg = brand.querySelector("svg");
  const listeners = new AbortController;
  const options = { signal: listeners.signal };
  const canAnimate = matchMedia("(any-hover: hover) and (prefers-reduced-motion: no-preference)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;pointer-events:none;display:none";
  const paths = [...svg.querySelectorAll("path")].map((path) => ({
    shape: new Path2D(path.getAttribute("d")),
    fill: path.getAttribute("fill")
  }));
  const box = svg.viewBox.baseVal;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (context)
    brand.append(canvas);
  let width, height, density, left, top, original, image, output;
  let grains = [], pointer, frame = 0, lastTime = 0, phase = 0;
  let entrance = [];
  function prepare(rect) {
    if (!context || !rect.width || !rect.height)
      return false;
    const ratio = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
    if (original && width === rect.width && height === rect.height && density === ratio)
      return true;
    width = rect.width;
    height = rect.height;
    density = ratio;
    const gutter = Math.max(0, Math.min(24, Math.floor(rect.left), Math.floor(document.documentElement.clientWidth - rect.right)));
    left = Math.round(gutter * ratio);
    top = Math.round(44 * ratio);
    const bottom = Math.max(0, Math.min(32, brand.parentElement.getBoundingClientRect().bottom - rect.bottom));
    canvas.width = Math.ceil(width * ratio) + 2 * left;
    canvas.height = Math.ceil((height + bottom) * ratio) + top;
    canvas.style.left = -left / ratio + "px";
    canvas.style.top = -top / ratio + "px";
    canvas.style.width = canvas.width / ratio + "px";
    canvas.style.height = canvas.height / ratio + "px";
    const scaleX = width * ratio / box.width, scaleY = height * ratio / box.height;
    context.setTransform(scaleX, 0, 0, scaleY, left - box.x * scaleX, top - box.y * scaleY);
    for (const path of paths) {
      context.fillStyle = path.fill;
      context.fill(path.shape);
    }
    context.resetTransform();
    image = context.getImageData(0, 0, canvas.width, canvas.height);
    output = new Uint32Array(image.data.buffer);
    original = output.slice();
    const spacing = Math.max(2.2, Math.min(3.4, width / 425)) * ratio;
    const cols = Math.ceil(canvas.width / spacing), rows = Math.ceil(canvas.height / spacing);
    let seed = 41;
    function random() {
      seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
      return seed / 4294967296;
    }
    const cells = Array.from({ length: cols * rows }, (_, i) => ({
      x: (i % cols + 0.08 + 0.84 * random()) * spacing,
      y: (Math.floor(i / cols) + 0.08 + 0.84 * random()) * spacing,
      grain: null
    }));
    grains = [];
    for (let y = top;y < top + Math.ceil(height * ratio); y++) {
      for (let x = left;x < left + Math.ceil(width * ratio); x++) {
        const index = y * canvas.width + x;
        const coverage = image.data[index * 4 + 3] / 255;
        if (!coverage)
          continue;
        const gx = Math.floor(x / spacing), gy = Math.floor(y / spacing);
        let nearest, best = Infinity;
        for (let cy = Math.max(0, gy - 1);cy <= Math.min(rows - 1, gy + 1); cy++) {
          for (let cx = Math.max(0, gx - 1);cx <= Math.min(cols - 1, gx + 1); cx++) {
            const cell = cells[cy * cols + cx];
            const distance = (x - cell.x) ** 2 + (y - cell.y) ** 2;
            if (distance < best) {
              best = distance;
              nearest = cell;
            }
          }
        }
        let grain = nearest.grain;
        if (!grain) {
          grain = {
            x: (nearest.x - left) / ratio,
            y: (nearest.y - top) / ratio,
            pixels: [],
            area: 0,
            centerX: 0,
            centerY: 0,
            dx: 0,
            dy: 0,
            speed: 0.55 + random() * 0.95,
            angle: random() * Math.PI * 2,
            release: random(),
            travel: random() ** 1.6,
            phase: random() * Math.PI * 2
          };
          nearest.grain = grain;
          grains.push(grain);
        }
        grain.pixels.push(index);
        grain.area += coverage;
        grain.centerX += (x + 0.5) * coverage;
        grain.centerY += (y + 0.5) * coverage;
      }
    }
    for (const grain of grains) {
      grain.centerX /= grain.area;
      grain.centerY /= grain.area;
      grain.radius = Math.sqrt(grain.area / Math.PI);
    }
    return true;
  }
  function reset() {
    frame = lastTime = 0;
    pointer = null;
    for (const g of grains)
      g.dx = g.dy = 0;
    canvas.style.display = "none";
    svg.style.opacity = "";
  }
  function draw(time) {
    const rect = svg.getBoundingClientRect();
    if (reducedMotion.matches || document.hidden || !brand.isConnected || !prepare(rect))
      return reset();
    const dt = Math.min(48, time - (lastTime || time - 16));
    lastTime = time;
    phase += dt * 0.001;
    const x = pointer ? pointer.x - rect.left : -1;
    const y = pointer ? pointer.y - rect.top : -1;
    const reach = fieldRadius(height);
    let affected = false;
    const moving = [];
    output.set(original);
    for (const g of grains) {
      let targetX = 0, targetY = 0;
      if (pointer) {
        const dx = g.x - x, dy = g.y - y;
        const proximity = 1 - Math.hypot(dx, dy) / reach;
        if (proximity > g.release * 0.62) {
          affected = true;
          const lift = Math.min(1, (proximity - g.release * 0.62) * 2.4);
          const outward = Math.atan2(dy, dx);
          const angle = g.angle + 0.4 * Math.sin(phase * 1.8 + g.phase);
          const travel = reach * (0.07 + 0.6 * g.travel) * lift;
          targetX = travel * (0.65 * Math.cos(angle) + 0.35 * Math.cos(outward));
          targetY = travel * (0.55 * Math.sin(angle) + 0.25 * Math.sin(outward) - 0.65);
        }
      }
      const follow = 1 - Math.exp(-dt * g.speed / (targetX || targetY ? 130 : 105));
      g.dx += (targetX - g.dx) * follow;
      g.dy += (targetY - g.dy) * follow;
      const shiftX = Math.round(g.dx * density);
      const shiftY = Math.round(g.dy * density);
      if (!shiftX && !shiftY)
        continue;
      for (const index of g.pixels)
        output[index] = 0;
      moving.push(g);
    }
    if (!moving.length && !affected)
      return reset();
    context.putImageData(image, 0, 0);
    context.beginPath();
    for (const grain of moving) {
      const cx = grain.centerX + grain.dx * density;
      const cy = grain.centerY + grain.dy * density;
      context.moveTo(cx + grain.radius, cy);
      context.arc(cx, cy, grain.radius, 0, Math.PI * 2);
    }
    context.fillStyle = paths[0].fill;
    context.fill();
    canvas.style.display = "block";
    svg.style.opacity = "0";
    frame = requestAnimationFrame(draw);
  }
  function fieldRadius(letterHeight) {
    return Math.max(52, Math.min(155, letterHeight * 0.82));
  }
  function track(event) {
    if (!canAnimate.matches || event.pointerType === "touch")
      return;
    const rect = svg.getBoundingClientRect();
    const reach = fieldRadius(rect.height);
    if (event.clientX < rect.left - reach || event.clientX > rect.right + reach || event.clientY < rect.top - reach || event.clientY > rect.bottom + reach) {
      pointer = null;
      return;
    }
    pointer = { x: event.clientX, y: event.clientY };
    if (!frame && !entrance.length && !svg.hasAttribute("data-awaiting-entry"))
      frame = requestAnimationFrame(draw);
  }
  footer.addEventListener("pointerenter", track, options);
  footer.addEventListener("pointermove", track, options);
  for (const type of ["pointerleave", "pointercancel"]) {
    footer.addEventListener(type, () => {
      pointer = null;
    }, options);
  }
  const keyframes = Array.from({ length: 33 }, (_, i) => {
    const progress = i / 32;
    const alpha = Math.min(1, Math.max(0, (progress - 0.015) / 0.66));
    return {
      offset: progress,
      transform: "translateY(" + 28 * (1 - progress) + "px)",
      opacity: alpha * alpha * (3 - 2 * alpha)
    };
  });
  function stopEntrance() {
    entrance.forEach((animation) => animation.cancel());
    entrance = [];
  }
  function playEntrance() {
    stopEntrance();
    svg.removeAttribute("data-awaiting-entry");
    if (reducedMotion.matches)
      return;
    if (frame) {
      cancelAnimationFrame(frame);
      reset();
    }
    const glyphs = [...svg.querySelectorAll("path")].sort((a, b) => a.getBBox().x - b.getBBox().x);
    const letterInterval = 45;
    const wordInterval = 70;
    entrance = glyphs.map((glyph, i) => glyph.animate(keyframes, {
      duration: 880,
      delay: i * letterInterval + (i >= 2 ? wordInterval - letterInterval : 0),
      easing: "cubic-bezier(.30,0,.16,1)",
      fill: "backwards"
    }));
    entrance[entrance.length - 1].onfinish = () => {
      entrance = [];
      if (pointer && !frame)
        frame = requestAnimationFrame(draw);
    };
  }
  const warmup = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting && canAnimate.matches && prepare(svg.getBoundingClientRect())) {
        warmup.disconnect();
      }
    }
  }, { rootMargin: "640px 0px" });
  warmup.observe(svg);
  const arrival = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && entry.boundingClientRect.height) {
      if (svg.hasAttribute("data-awaiting-entry"))
        playEntrance();
    } else {
      stopEntrance();
      if (frame) {
        cancelAnimationFrame(frame);
        reset();
      }
    }
  }, { threshold: 0 });
  svg.setAttribute("data-awaiting-entry", "");
  arrival.observe(svg);
  const groups = [...footer.querySelectorAll(".footer-a__top > *, .footer-a__copyright")];
  function reveal(group, delay) {
    if (reducedMotion.matches || group.matches(":focus-within"))
      return;
    group.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 600, delay, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
  }
  const groupObserver = new IntersectionObserver((entries) => {
    let delay = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting || !entry.boundingClientRect.height)
        continue;
      groupObserver.unobserve(entry.target);
      reveal(entry.target, delay);
      delay += 140;
    }
  }, { threshold: 0.12 });
  groups.forEach((group) => groupObserver.observe(group));
  const stopGroup = (group) => group.getAnimations().forEach((animation) => animation.cancel());
  footer.addEventListener("focusin", (event) => {
    groups.filter((group) => group.contains(event.target)).forEach(stopGroup);
  }, options);
  footer.addEventListener("interfold-footer-replay", () => {
    groupObserver.disconnect();
    groups.forEach((group, i) => {
      stopGroup(group);
      reveal(group, i * 140);
    });
    playEntrance();
  }, options);
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) {
      stopEntrance();
      groups.forEach(stopGroup);
      cancelAnimationFrame(frame);
      reset();
    }
  }, options);
  footer.dataset.motionReady = "";
  return () => {
    listeners.abort();
    warmup.disconnect();
    arrival.disconnect();
    groupObserver.disconnect();
    groups.forEach(stopGroup);
    stopEntrance();
    cancelAnimationFrame(frame);
    reset();
    canvas.remove();
    svg.removeAttribute("data-awaiting-entry");
    delete footer.dataset.motionReady;
  };
}

// packages/site-header/src/footerWordmark.tsx
import { jsx as jsx5, jsxs as jsxs5 } from "react/jsx-runtime";
function FooterWordmark() {
  return /* @__PURE__ */ jsxs5("svg", {
    role: "img",
    "aria-label": "The Interfold",
    focusable: "false",
    width: "1000",
    height: "144",
    viewBox: "0 0 1000 144",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    children: [
      /* @__PURE__ */ jsx5("path", {
        d: "M941.049 142.839C920.853 142.839 905.023 126.282 905.023 101.355C905.023 73.881 925.402 54.4126 950.51 54.4126C958.152 54.4126 965.248 56.2321 970.343 58.9613V24.0274C970.343 17.4773 967.068 15.2939 955.059 17.4773V10.1994L985.99 2.01172V121.187C985.99 126.828 989.265 129.739 1000 127.738V134.106L970.889 143.203V125.554C964.52 135.743 953.604 142.839 941.049 142.839ZM920.671 97.1703C920.671 116.093 932.316 130.103 947.963 130.103C957.97 130.103 966.158 124.462 970.343 116.457V80.795C970.343 68.7865 961.427 62.6003 950.51 62.6003C932.861 62.6003 920.671 77.52 920.671 97.1703Z",
        fill: "#3a5e3c"
      }),
      /* @__PURE__ */ jsx5("path", {
        d: "M856.032 140.656V132.468H869.678V24.0274C869.678 17.4773 866.403 15.2939 854.395 17.4773V10.1994L885.326 2.01172V132.468H898.972V140.656H856.032Z",
        fill: "#3a5e3c"
      }),
      /* @__PURE__ */ jsx5("path", {
        d: "M807.652 142.837C784.362 142.837 765.258 125.734 765.258 98.4415C765.258 71.1493 784.362 54.4102 807.652 54.4102C830.941 54.4102 850.046 71.1493 850.046 98.4415C850.046 125.734 830.941 142.837 807.652 142.837ZM807.652 134.467C822.753 134.467 833.306 120.457 833.306 98.4415C833.306 76.4258 822.753 62.7797 807.652 62.7797C792.55 62.7797 781.997 76.4258 781.997 98.4415C781.997 120.457 792.55 134.467 807.652 134.467Z",
        fill: "#3a5e3c"
      }),
      /* @__PURE__ */ jsx5("path", {
        d: "M704.534 140.645V132.458H720.182V66.5928H703.988V56.5857H720.182V46.0327C720.182 18.0128 741.834 0 766.76 0C769.308 0 771.673 0.181956 773.856 0.545847V17.285C767.488 14.01 761.12 12.5544 755.48 12.5544C742.743 12.5544 735.829 20.3781 735.829 35.1159V56.5857H761.666L758.937 66.5928H735.829V132.458H752.205V140.645H704.534Z",
        fill: "#3a5e3c"
      }),
      /* @__PURE__ */ jsx5("path", {
        d: "M636.232 140.655V132.468H649.332V75.336C649.332 69.6956 646.057 66.7844 635.504 68.7859V62.4177L664.434 53.3203V78.2471C668.073 66.4205 680.081 53.6842 697.912 54.0481V71.879C696.093 71.3331 693.545 70.9692 690.634 70.9692C679.353 70.9692 669.71 76.4277 664.979 86.6167V132.468H683.356V140.655H636.232Z",
        fill: "#3a5e3c"
      }),
      /* @__PURE__ */ jsx5("path", {
        d: "M590.148 142.837C569.042 142.837 552.121 127.007 552.121 100.989C552.121 73.5147 569.588 54.4102 593.059 54.4102C611.982 54.4102 626.538 66.6007 626.72 90.7997L566.495 90.4358C566.313 91.8914 566.313 92.983 566.313 94.4386C566.313 112.451 576.684 128.463 594.697 128.463C604.704 128.463 614.711 122.822 618.714 113.725H626.538C620.897 133.375 606.706 142.837 590.148 142.837ZM567.587 83.3398L609.071 82.794C608.525 70.4215 602.157 62.9617 591.058 62.9617C579.959 62.9617 570.862 70.6035 567.587 83.3398Z",
        fill: "#3a5e3c"
      }),
      /* @__PURE__ */ jsx5("path", {
        d: "M522.383 142.83C511.102 142.83 503.097 136.644 503.097 124.09V66.5941H485.266V56.587H503.097V34.7532L518.562 28.2031V56.587H544.945L542.033 66.5941H518.562V120.814C518.562 127.183 521.837 130.276 527.114 130.276C532.026 130.276 537.303 126.819 539.304 120.996H546.764C542.943 136.462 533.482 142.83 522.383 142.83Z",
        fill: "#3a5e3c"
      }),
      /* @__PURE__ */ jsx5("path", {
        d: "M443.436 140.655V132.468H456.718V83.5236C456.718 72.4248 449.986 66.0566 439.979 66.0566C431.246 66.0566 421.966 70.6053 417.054 79.7027V132.468H430.336V140.655H388.306V132.468H401.406V75.336C401.406 70.2414 398.131 67.3303 387.578 69.3317V62.4177L417.054 53.3203V70.2414C423.058 61.1441 434.703 54.412 446.347 54.412C461.631 54.412 472.366 64.2372 472.366 80.9763V132.468H485.284V140.655H443.436Z",
        fill: "#3a5e3c"
      }),
      /* @__PURE__ */ jsx5("path", {
        d: "M327.48 140.656V131.559H344.22V22.3904H327.48V13.293H377.698V22.3904H360.959V131.559H377.698V140.656H327.48Z",
        fill: "#3a5e3c"
      }),
      /* @__PURE__ */ jsx5("path", {
        d: "M246.527 142.837C225.421 142.837 208.5 127.007 208.5 100.989C208.5 73.5147 225.967 54.4102 249.438 54.4102C268.361 54.4102 282.917 66.6007 283.099 90.7997L222.874 90.4358C222.692 91.8914 222.692 92.983 222.692 94.4386C222.692 112.451 233.063 128.463 251.076 128.463C261.083 128.463 271.09 122.822 275.093 113.725H282.917C277.276 133.375 263.084 142.837 246.527 142.837ZM223.966 83.3398L265.45 82.794C264.904 70.4215 258.536 62.9617 247.437 62.9617C236.338 62.9617 227.241 70.6035 223.966 83.3398Z",
        fill: "#3a5e3c"
      }),
      /* @__PURE__ */ jsx5("path", {
        d: "M26.2005 140.643V131.546H48.2163V22.3775H36.0257C14.3739 22.3775 8.00572 31.111 8.00572 50.3975H0V13.2802H106.44L134.642 5.82031V70.2298C140.646 61.1324 152.291 54.4003 163.935 54.4003C179.219 54.4003 189.954 64.2255 189.954 80.9647V132.456H202.872V140.643H161.024V132.456H174.306V83.5119C174.306 72.4131 167.574 66.045 157.567 66.045C148.834 66.045 139.554 70.5937 134.642 79.691V132.456H147.924V140.643H105.712V132.456H118.994V22.3775H64.9555V131.546H87.1531V140.643H26.2005Z",
        fill: "#3a5e3c"
      })
    ]
  });
}

// packages/site-header/src/footer.tsx
import { jsx as jsx6, jsxs as jsxs6 } from "react/jsx-runtime";
function LinkGroup({ group }) {
  return /* @__PURE__ */ jsxs6("div", {
    className: "site-footer-group",
    children: [
      /* @__PURE__ */ jsx6("p", {
        className: "site-footer-label",
        children: group.title
      }),
      /* @__PURE__ */ jsx6("div", {
        className: "site-footer-links",
        children: group.links.map((link) => /* @__PURE__ */ jsx6("a", {
          href: link.href,
          target: link.target,
          rel: link.target === "_blank" ? "noopener noreferrer" : undefined,
          children: link.label
        }, link.href))
      })
    ]
  });
}
function SiteFooter({
  siteUrl = "https://theinterfold.com",
  background = "#d9fce8",
  linkGroups,
  productGroup,
  showUpdates = true,
  description,
  copyright = "All Rights Reserved © 2026",
  copyrightPosition = "above",
  aside
}) {
  const origin = siteUrl.replace(/\/$/, "");
  const groups = linkGroups ?? [
    { title: "The Interfold", links: [
      { label: "Main site", href: origin + "/" },
      { label: "Governance", href: "https://governance.theinterfold.com/" },
      { label: "Dashboard", href: "https://dashboard.theinterfold.com/" }
    ] },
    { title: "Resources", links: [
      { label: "Documentation", href: "https://docs.theinterfold.com/" },
      { label: "GitHub", href: "https://github.com/theinterfold/interfold" },
      { label: "Blog", href: "https://blog.theinterfold.com/" }
    ] }
  ];
  const directoryGroups = [
    ...groups,
    { title: "Legal", links: [
      { label: "Privacy", href: origin + "/privacy" },
      { label: "Terms & Conditions", href: origin + "/terms" }
    ] },
    { title: "Community", links: [
      { label: "Telegram", href: "https://t.me/enclave_e3" },
      { label: "X", href: "https://x.com/theinterfold" }
    ] }
  ];
  const product = productGroup ? /* @__PURE__ */ jsx6(LinkGroup, {
    group: productGroup
  }) : aside ?? (showUpdates && /* @__PURE__ */ jsx6(GhostSignupForm, {
    label: "Newsletter"
  }));
  const footerRef = useRef2(null);
  useEffect3(() => {
    if (footerRef.current)
      return mountFooterMotion(footerRef.current);
  }, []);
  const rights = /* @__PURE__ */ jsxs6("div", {
    className: "footer-a__copyright",
    children: [
      description && /* @__PURE__ */ jsx6("p", {
        className: "site-footer-label footer-a__description",
        children: description
      }),
      /* @__PURE__ */ jsx6("p", {
        className: "site-footer-label",
        children: copyright
      })
    ]
  });
  return /* @__PURE__ */ jsx6("footer", {
    ref: footerRef,
    id: "site-footer",
    className: "site-footer footer-a",
    "data-copyright": copyrightPosition,
    style: { backgroundColor: background },
    children: /* @__PURE__ */ jsxs6("div", {
      className: "footer-a__frame",
      children: [
        /* @__PURE__ */ jsxs6("div", {
          className: "footer-a__top",
          children: [
            directoryGroups.map((group) => /* @__PURE__ */ jsx6(LinkGroup, {
              group
            }, group.title)),
            product && /* @__PURE__ */ jsx6("div", {
              className: "footer-a__aside",
              children: product
            })
          ]
        }),
        copyrightPosition === "above" && rights,
        /* @__PURE__ */ jsx6("div", {
          className: "footer-a__brand",
          children: /* @__PURE__ */ jsx6(FooterWordmark, {})
        }),
        copyrightPosition === "below" && rights
      ]
    })
  });
}
// packages/site-header/src/chevron.tsx
import { jsx as jsx7, jsxs as jsxs7 } from "react/jsx-runtime";
function BendingChevron({
  open,
  width = 10,
  thickness = 1.6,
  className = "",
  style
}) {
  return /* @__PURE__ */ jsxs7("span", {
    "aria-hidden": "true",
    className: `interfold-chevron ${className}`,
    "data-open": open,
    style: {
      "--chevron-width": typeof width === "number" ? `${width}px` : width,
      "--chevron-thickness": typeof thickness === "number" ? `${thickness}px` : thickness,
      ...style
    },
    children: [
      /* @__PURE__ */ jsx7("span", {
        className: "interfold-chevron-arm interfold-chevron-left"
      }),
      /* @__PURE__ */ jsx7("span", {
        className: "interfold-chevron-arm interfold-chevron-right"
      })
    ]
  });
}
// packages/site-header/src/mobileMenu.ts
import { useEffect as useEffect4, useRef as useRef3 } from "react";
function useMobileMenuBehavior(open, onOpenChange) {
  const dialogRef = useRef3(null);
  useEffect4(() => {
    if (!open)
      return;
    const previousFocus = document.activeElement;
    const scrollY = window.scrollY;
    const previous = {
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
      overflow: document.body.style.overflow,
      htmlOverflow: document.documentElement.style.overflow
    };
    const controls = () => [
      ...Array.from(dialogRef.current?.querySelectorAll('a[href], button:not([disabled]), [tabindex="0"]') ?? []),
      ...Array.from(document.querySelectorAll(".interfold-mobile-menu-trigger button:not([disabled]), .interfold-mobile-menu-trigger [role='button']"))
    ].filter((item) => !!item && item.tabIndex >= 0 && !item.closest("[inert], [aria-hidden='true']") && item.getClientRects().length > 0);
    const hasForegroundDialog = () => Array.from(document.querySelectorAll('[role="dialog"], [role="alertdialog"], dialog[open]')).some((dialog) => dialog !== dialogRef.current && !dialog.contains(dialogRef.current) && !dialog.closest('[hidden], [inert], [aria-hidden="true"]') && dialog.getClientRects().length > 0);
    const onKey = (event) => {
      if (event.defaultPrevented || hasForegroundDialog())
        return;
      if (event.key === "Escape") {
        event.preventDefault();
        onOpenChange?.(false);
      }
      if (event.key !== "Tab")
        return;
      const items = controls();
      const current = items.indexOf(document.activeElement);
      event.preventDefault();
      const next = current < 0 ? event.shiftKey ? items.length - 1 : 0 : (current + (event.shiftKey ? -1 : 1) + items.length) % items.length;
      items[next]?.focus({ preventScroll: true });
    };
    const onFocus = (event) => {
      if (hasForegroundDialog())
        return;
      const target = event.target;
      if (!dialogRef.current?.contains(target) && !target.closest(".interfold-mobile-menu-trigger")) {
        controls()[0]?.focus({ preventScroll: true });
      }
    };
    document.documentElement.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    window.addEventListener("focusin", onFocus);
    controls()[0]?.focus({ preventScroll: true });
    const desktop = window.matchMedia("(min-width: 1280px)");
    const onDesktop = () => {
      if (desktop.matches)
        onOpenChange?.(false);
    };
    desktop.addEventListener("change", onDesktop);
    onDesktop();
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("focusin", onFocus);
      desktop.removeEventListener("change", onDesktop);
      document.body.style.position = previous.position;
      document.body.style.top = previous.top;
      document.body.style.width = previous.width;
      document.body.style.overflow = previous.overflow;
      document.documentElement.style.overflow = previous.htmlOverflow;
      window.scrollTo(0, scrollY);
      if (previousFocus?.isConnected)
        previousFocus.focus({ preventScroll: true });
    };
  }, [open, onOpenChange]);
  return dialogRef;
}

// packages/site-header/src/index.tsx
import { jsx as jsx8, jsxs as jsxs8 } from "react/jsx-runtime";
function SiteHeaderChrome({
  variant = "responsive",
  layout,
  governance = false,
  homeHref = "/",
  HomeLink = "a",
  brandLinkProps,
  symbolLinkProps,
  navigation,
  navigationLabel = "Main navigation",
  extendedBrand = governance,
  className = "",
  ...props
}) {
  const selectedLayout = useHeaderLayout(layout);
  const headerRef = useRef4(null);
  const [ready, setReady] = useState2(false);
  const [entrance, setEntrance] = useState2(0);
  useBeforePaint(() => {
    const header = headerRef.current;
    if (!header)
      return;
    const runtime = installHeaderEntranceRuntime();
    setReady(true);
    setEntrance(runtime.prepare(header).revision);
    const replay = () => setEntrance(runtime.prepare(header, true).revision);
    window.addEventListener("interfold:navbar-replay", replay);
    return () => {
      window.removeEventListener("interfold:navbar-replay", replay);
      runtime.release(header);
    };
  }, [variant]);
  return /* @__PURE__ */ jsx8("header", {
    ...props,
    ref: headerRef,
    suppressHydrationWarning: true,
    className: `site-header-chrome ${className}`,
    "data-ready": ready,
    "data-entrance": entrance ? "playing" : "static",
    "data-variant": variant,
    "data-layout": selectedLayout,
    "data-extended-brand": extendedBrand || undefined,
    children: /* @__PURE__ */ jsxs8("div", {
      className: "site-header-grid",
      children: [
        /* @__PURE__ */ jsxs8("div", {
          className: selectedLayout === "current" ? "site-header-identity" : "site-header-lockup",
          children: [
            /* @__PURE__ */ jsx8("div", {
              className: "site-header-symbol-slot",
              children: /* @__PURE__ */ jsx8(HomeLink, {
                ...symbolLinkProps,
                href: homeHref,
                "aria-hidden": "true",
                tabIndex: -1,
                className: "site-header-symbol",
                children: /* @__PURE__ */ jsx8(InterfoldSymbol, {
                  animated: true,
                  lockup: true
                })
              })
            }),
            /* @__PURE__ */ jsx8("div", {
              className: "site-header-brand-slot",
              children: /* @__PURE__ */ jsx8(HomeLink, {
                ...brandLinkProps,
                href: homeHref,
                "aria-label": governance ? "The Interfold Governance home" : "The Interfold home",
                className: "site-header-brand",
                children: /* @__PURE__ */ jsx8(HeaderWordmark, {
                  governance
                })
              })
            })
          ]
        }),
        navigation && /* @__PURE__ */ jsx8("nav", {
          "aria-label": navigationLabel,
          className: "site-header-navigation",
          children: navigation
        })
      ]
    })
  });
}
export {
  BendingChevron,
  GhostSignupForm,
  HEADER_ENTRANCE_BOOTSTRAP,
  HeaderWordmark,
  INTERFOLD_OUTLINE_RATIO,
  INTERFOLD_SYMBOL_ASPECT_RATIO,
  InterfoldSymbol,
  SiteFooter,
  SiteHeaderChrome,
  SiteHeaderMenuButton,
  useMobileMenuBehavior
};
