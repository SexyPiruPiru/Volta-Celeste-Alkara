/* =====================================================================
 * PWA — SERVICE WORKER & PROMPT DI INSTALLAZIONE (OFFLINE-FIRST)
 * ===================================================================== */

(function () {
  let deferredPrompt = null;
  const installBtn = document.getElementById("installAppBtn");

  window.addEventListener("beforeinstallprompt", (ev) => {
    ev.preventDefault();
    deferredPrompt = ev;
    if (installBtn) installBtn.classList.remove("hidden");
  });

  if (installBtn) {
    installBtn.addEventListener("click", async () => {
      if (!deferredPrompt) return;
      const menu = document.getElementById("dataMenuPanel");
      if (menu) menu.classList.add("hidden");
      deferredPrompt.prompt();
      try {
        const choice = await deferredPrompt.userChoice;
        if (choice && choice.outcome === "accepted" && typeof showToast === "function") {
          showToast("Lunario di Alkara installato");
        }
      } catch (err) {
        console.warn("Prompt installazione annullato:", err);
      }
      deferredPrompt = null;
      installBtn.classList.add("hidden");
    });
  }

  window.addEventListener("appinstalled", () => {
    if (installBtn) installBtn.classList.add("hidden");
    if (typeof showToast === "function") {
      showToast("App pronta anche offline");
    }
  });

  // Registra il Service Worker solo su http/https (nessun errore via file://)
  if ("serviceWorker" in navigator && /^https?:$/i.test(window.location.protocol)) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch((err) => {
        console.warn("Registrazione Service Worker fallita:", err);
      });
    });
  }
})();
