/*
 * Shared helpers for the Chapter 1, Chapter 2, Chapter 3, Chapter 4, Chapter 5, Chapter 7, and Chapter 12 figure experiments.
 * No DOM framework, no network, no dependencies.
 */
(function (root, factory) {
  "use strict";

  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.FigureLabUI = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function clamp(value, min, max) {
    if (!Number.isFinite(value)) {
      return min;
    }
    return Math.min(max, Math.max(min, value));
  }

  function formatNumber(value, digits) {
    if (!Number.isFinite(value)) {
      return "—";
    }
    return value.toFixed(digits);
  }

  function announce(element, message, delayMs) {
    if (!element) {
      return;
    }
    const delay = Number.isFinite(delayMs) ? delayMs : 250;
    clearTimeout(element.labAnnounceTimer);
    element.labAnnounceTimer = setTimeout(function () {
      element.textContent = message;
    }, delay);
  }

  function scheduleFrame(callback) {
    let pending = false;
    return function () {
      if (pending) {
        return;
      }
      pending = true;
      const run = function () {
        pending = false;
        callback();
      };
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(run);
      } else {
        setTimeout(run, 0);
      }
    };
  }

  function bindPin(button, options) {
    if (!button) {
      return;
    }
    const settings = options || {};
    const unpinnedLabel = settings.label || "Pin image to top";
    const pinnedLabel = settings.pinnedLabel || "Unpin image";
    const pinnedAnnouncement =
      settings.pinnedAnnouncement || "Image pinned to the top of the page.";
    const unpinnedAnnouncement = settings.unpinnedAnnouncement || "Image unpinned.";

    button.addEventListener("click", function () {
      const pinned = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(pinned));
      button.textContent = pinned ? pinnedLabel : unpinnedLabel;
      document.body.classList.toggle("is-pinned", pinned);
      if (settings.announcer) {
        announce(
          settings.announcer,
          pinned ? pinnedAnnouncement : unpinnedAnnouncement,
          0,
        );
      }
    });
  }

  return Object.freeze({
    clamp,
    formatNumber,
    announce,
    scheduleFrame,
    bindPin,
  });
});
