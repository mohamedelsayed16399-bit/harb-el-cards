/* =========================================================
   حرب البطاقات — نقطة البداية
   ========================================================= */
"use strict";

(function(){
  let deferredPrompt = null;

  function boot(){
    UI.init();

    // زر التثبيت (PWA)
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredPrompt = e;
      if (document.getElementById("btn-install")) return;
      const wrap = document.querySelector(".home-actions");
      if (!wrap) return;
      const btn = document.createElement("button");
      btn.className = "btn btn-ghost";
      btn.id = "btn-install";
      btn.textContent = "ثبّت اللعبة على جهازك";
      btn.addEventListener("click", async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        try { await deferredPrompt.userChoice; } catch(err){}
        deferredPrompt = null;
        btn.remove();
      });
      wrap.appendChild(btn);
    });

    // تسجيل عامل الخدمة للعمل بلا إنترنت
    if ("serviceWorker" in navigator && location.protocol === "https:"){
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js").catch(() => {});
      });
    }

    // منع التكبير بإيماءة مزدوجة على الأزرار
    document.addEventListener("gesturestart", (e) => e.preventDefault());
  }

  if (document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
