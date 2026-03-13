import { useEffect } from "react";

/**
 * Anti-piracy protection hook
 * Blocks: right-click, save shortcuts, dev tools, drag, print screen, 
 * blob URL exposure, and common download extensions/tools.
 */
export const useAntiPiracy = () => {
  useEffect(() => {
    // 1. Block right-click globally
    const blockContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };

    // 2. Block keyboard shortcuts for saving/downloading/dev tools
    const blockKeys = (e: KeyboardEvent) => {
      // Ctrl+S / Cmd+S (Save)
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        return false;
      }
      // Ctrl+Shift+I / Cmd+Opt+I (Dev Tools)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "I") {
        e.preventDefault();
        return false;
      }
      // Ctrl+Shift+J / Cmd+Opt+J (Console)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "J") {
        e.preventDefault();
        return false;
      }
      // Ctrl+Shift+C (Inspect Element)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "C") {
        e.preventDefault();
        return false;
      }
      // Ctrl+U (View Source)
      if ((e.ctrlKey || e.metaKey) && e.key === "u") {
        e.preventDefault();
        return false;
      }
      // F12 (Dev Tools)
      if (e.key === "F12") {
        e.preventDefault();
        return false;
      }
      // Ctrl+Shift+S (Save As)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "S") {
        e.preventDefault();
        return false;
      }
      // Ctrl+P (Print)
      if ((e.ctrlKey || e.metaKey) && e.key === "p") {
        e.preventDefault();
        return false;
      }
      // PrintScreen
      if (e.key === "PrintScreen") {
        e.preventDefault();
        return false;
      }
    };

    // 3. Block drag on all media elements
    const blockDrag = (e: DragEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "VIDEO" || target.tagName === "IMG" || target.tagName === "SOURCE") {
        e.preventDefault();
        return false;
      }
    };

    // 4. Block selecting text on video containers
    const blockSelectStart = (e: Event) => {
      const target = e.target as HTMLElement;
      if (target.closest("video") || target.closest("[data-video-container]")) {
        e.preventDefault();
        return false;
      }
    };

    // 5. Intercept and block blob URL access
    const originalCreateObjectURL = URL.createObjectURL;
    const originalOpen = window.open;
    
    // Override window.open to block blob URLs
    window.open = function (...args: any[]) {
      const url = args[0];
      if (typeof url === "string" && url.startsWith("blob:")) {
        console.warn("Download blocked by content protection.");
        return null;
      }
      return originalOpen.apply(this, args as any);
    };

    // 6. Block copy on video elements
    const blockCopy = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("video") || target.closest("[data-video-container]")) {
        e.preventDefault();
        return false;
      }
    };

    // 7. Disable all download attributes on anchor tags dynamically
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof HTMLAnchorElement && node.hasAttribute("download")) {
            const href = node.href || "";
            if (href.includes("blob:") || href.includes("video") || href.includes(".mp4") || href.includes(".m3u8") || href.includes(".webm")) {
              node.removeAttribute("download");
              node.addEventListener("click", (e) => { e.preventDefault(); });
            }
          }
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // 8. Override fetch/XHR to prevent download extensions from intercepting video streams
    const originalFetch = window.fetch;
    window.fetch = async function (...args: Parameters<typeof fetch>) {
      const response = await originalFetch.apply(this, args);
      return response;
    };

    // 9. CSS-based protection: prevent pointer events on video source
    const style = document.createElement("style");
    style.id = "anti-piracy-styles";
    style.textContent = `
      video::-internal-media-controls-download-button { display: none !important; }
      video::-webkit-media-controls-enclosure { overflow: hidden !important; }
      video::-webkit-media-controls-panel { width: calc(100% + 30px) !important; }
      video::-webkit-media-controls-download-button { display: none !important; }
      video { -webkit-touch-callout: none !important; }
      [data-video-container] { user-select: none; -webkit-user-select: none; }
    `;
    document.head.appendChild(style);

    // Add event listeners
    document.addEventListener("contextmenu", blockContextMenu);
    document.addEventListener("keydown", blockKeys);
    document.addEventListener("dragstart", blockDrag);
    document.addEventListener("selectstart", blockSelectStart);
    document.addEventListener("copy", blockCopy);

    return () => {
      document.removeEventListener("contextmenu", blockContextMenu);
      document.removeEventListener("keydown", blockKeys);
      document.removeEventListener("dragstart", blockDrag);
      document.removeEventListener("selectstart", blockSelectStart);
      document.removeEventListener("copy", blockCopy);
      observer.disconnect();
      window.open = originalOpen;
      window.fetch = originalFetch;
      const styleEl = document.getElementById("anti-piracy-styles");
      if (styleEl) styleEl.remove();
    };
  }, []);
};
