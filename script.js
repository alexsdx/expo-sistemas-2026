/* ============================================================
   EXPO SISTEMAS 2026 - comportamiento del sitio
   ============================================================ */

/* ------------------------------------------------------------
   DATOS EDITABLES
   ------------------------------------------------------------ */

// Correo de contacto (aparece en el pie como enlace "mailto").
// Si queda vacío se usa el texto de index.html.
const CONTACTO = "alejandro.ep@cdmadero.tecnm.mx";

/* ------------------------------------------------------------ */

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Navegación ---------- */
const nav = $("#nav");
const toggle = $("#navToggle");
const links = $("#navLinks");

const pintarNav = () => nav.classList.toggle("is-solid", window.scrollY > 24);
pintarNav();
window.addEventListener("scroll", pintarNav, { passive: true });

const cerrarMenu = () => {
  links.classList.remove("is-open");
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-label", "Abrir menú");
};
toggle.addEventListener("click", () => {
  const abierto = links.classList.toggle("is-open");
  toggle.setAttribute("aria-expanded", String(abierto));
  toggle.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
  if (abierto) nav.classList.add("is-solid");
});
$$("a", links).forEach((a) => a.addEventListener("click", cerrarMenu));

// Resalta en el menú la sección visible.
if ("IntersectionObserver" in window) {
  const enlaces = $$("a[href^='#']", links);
  const porId = new Map(enlaces.map((a) => [a.getAttribute("href").slice(1), a]));
  const obsNav = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      enlaces.forEach((a) => a.classList.remove("is-here"));
      const a = porId.get(e.target.id);
      if (a) a.classList.add("is-here");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  porId.forEach((_, id) => { const s = document.getElementById(id); if (s) obsNav.observe(s); });
}

/* ---------- Contacto ---------- */
if (CONTACTO.trim() !== "") {
  const correo = CONTACTO.trim();
  const p = $("#contactoTexto");
  const a = document.createElement("a");
  a.href = "mailto:" + correo + "?subject=" + encodeURIComponent("Expo Sistemas 2026");
  a.textContent = correo;
  p.replaceChildren("Escríbenos a ", a, ".");
}

/* ---------- Portada: video de fondo ---------- */
// La foto queda debajo: se ve mientras carga, si el video falla, con
// "reducir movimiento" o con ahorro de datos.
(() => {
  const v = $("#portadaVideo");
  const boton = $("#portadaPausa");
  if (!v || !boton) return;
  const vertical = window.matchMedia("(max-aspect-ratio: 4/5)");
  const ahorro = !!(navigator.connection && navigator.connection.saveData);
  let quiere = !sinMovimiento && !ahorro;
  let visible = true;

  const pintar = () => {
    boton.classList.toggle("is-pausado", !quiere);
    boton.setAttribute("aria-label", quiere ? "Pausar el video de fondo" : "Reproducir el video de fondo");
  };
  const aplicar = () => {
    if (!quiere || !visible || document.hidden) { v.pause(); return; }
    const src = vertical.matches ? v.dataset.v : v.dataset.h;
    if (v.getAttribute("src") !== src) { v.classList.remove("is-on"); v.src = src; }
    v.muted = true;
    const p = v.play();
    // El navegador bloqueó la reproducción automática (p. ej. ahorro de batería).
    if (p) p.catch((e) => { if (e.name === "NotAllowedError") { quiere = false; pintar(); } });
  };

  v.addEventListener("playing", () => v.classList.add("is-on"));
  v.addEventListener("error", () => { v.classList.remove("is-on"); boton.hidden = true; });
  boton.addEventListener("click", () => { quiere = !quiere; pintar(); aplicar(); });
  vertical.addEventListener("change", aplicar);
  document.addEventListener("visibilitychange", aplicar);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((en) => { visible = en[en.length - 1].isIntersecting; aplicar(); }).observe($(".hero"));
  }
  boton.hidden = false;
  pintar();
  aplicar();
})();

/* ---------- Videos con capítulos ---------- */
(() => {
  const videos = $$(".video video");

  const reproducir = (v, t) => {
    v.closest(".video").classList.add("is-activo");
    if (t !== undefined) {
      if (v.readyState >= 1) v.currentTime = t;
      else v.addEventListener("loadedmetadata", () => { v.currentTime = t; }, { once: true });
    }
    const p = v.play();
    if (p) p.catch(() => {}); // Si el navegador lo impide, quedan los controles.
  };

  $$("[data-video]").forEach((b) => b.addEventListener("click", () => {
    const v = document.getElementById(b.dataset.video);
    reproducir(v, b.dataset.t === undefined ? undefined : Number(b.dataset.t));
    const r = v.getBoundingClientRect();
    if (r.top < 64 || r.bottom > window.innerHeight) {
      v.closest(".video").scrollIntoView({ behavior: sinMovimiento ? "auto" : "smooth", block: "start" });
    }
    v.focus({ preventScroll: true });
  }));

  videos.forEach((v) => {
    const caps = $$(".caps button", v.closest(".video"));
    v.addEventListener("play", () => {
      v.closest(".video").classList.add("is-activo");
      videos.forEach((x) => { if (x !== v) x.pause(); });
    });
    v.addEventListener("timeupdate", () => {
      const actual = caps.filter((c) => Number(c.dataset.t) <= v.currentTime + 0.3).pop();
      caps.forEach((c) => {
        c.classList.toggle("is-on", c === actual);
        if (c === actual) c.setAttribute("aria-current", "true"); else c.removeAttribute("aria-current");
      });
    });
  });
})();

/* ---------- Galería con filtros ---------- */
const itemsGaleria = $$(".galeria__item");
const filtros = $$(".filtros button");

filtros.forEach((b) => {
  const f = b.dataset.filtro;
  const n = f === "todas" ? itemsGaleria.length : itemsGaleria.filter((li) => li.dataset.cat === f).length;
  $("span", b).textContent = n;
  b.addEventListener("click", () => {
    filtros.forEach((x) => { x.classList.toggle("is-on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    itemsGaleria.forEach((li) => {
      const ver = f === "todas" || li.dataset.cat === f;
      li.hidden = !ver;
      if (ver) { li.style.animation = "none"; void li.offsetWidth; li.style.animation = ""; }
    });
  });
});

/* ---------- Visor de fotos ---------- */
(() => {
  const visor = $("#visor");
  if (!visor || typeof visor.showModal !== "function") return;
  const img = $("#visorImg");
  const cap = $("#visorCap");
  const num = $("#visorNum");
  const cred = $("#visorCred");

  // Todas las fotos, en el orden de la galería.
  const todas = itemsGaleria.map((li) => {
    const b = $(".foto-btn", li);
    const im = $("img", b);
    return { nombre: b.dataset.foto, src: b.dataset.grande, texto: im.alt, credito: b.dataset.credito || "", li };
  });
  let lista = todas;
  let i = 0;

  const precargar = (k) => { const f = lista[(k + lista.length) % lista.length]; if (f) { const p = new Image(); p.src = f.src; } };
  const pintar = () => {
    const f = lista[i];
    img.classList.add("is-cargando");
    img.onload = () => img.classList.remove("is-cargando");
    img.src = f.src;
    img.alt = f.texto;
    cap.textContent = f.texto;
    cred.textContent = f.credito ? "Foto: " + f.credito : "";
    num.textContent = String(i + 1).padStart(2, "0") + " / " + String(lista.length).padStart(2, "0");
    precargar(i + 1); precargar(i - 1);
  };
  const ir = (paso) => { i = (i + paso + lista.length) % lista.length; pintar(); };
  const abrir = (nombre, desdeGaleria) => {
    lista = desdeGaleria ? todas.filter((f) => !f.li.hidden) : todas;
    i = Math.max(0, lista.findIndex((f) => f.nombre === nombre));
    pintar();
    visor.showModal();
    document.body.style.overflow = "hidden";
  };

  $$(".foto-btn[data-foto]").forEach((b) => {
    b.addEventListener("click", () => abrir(b.dataset.foto, !!b.closest(".galeria")));
  });
  $("#visorPrev").addEventListener("click", () => ir(-1));
  $("#visorNext").addEventListener("click", () => ir(1));
  $("#visorCerrar").addEventListener("click", () => visor.close());
  visor.addEventListener("close", () => { document.body.style.overflow = ""; });
  visor.addEventListener("click", (e) => { if (e.target === visor || e.target.classList.contains("visor__fig")) visor.close(); });
  visor.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); ir(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); ir(-1); }
  });

  // Deslizar con el dedo.
  let x0 = null;
  visor.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  visor.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 45) ir(dx < 0 ? 1 : -1);
    x0 = null;
  });
})();

/* ---------- Cifras que cuentan ---------- */
const contar = (el) => {
  const meta = Number(el.dataset.cuenta);
  if (sinMovimiento || !meta) return;
  const t0 = performance.now();
  const dur = 1300;
  const paso = (t) => {
    const p = Math.min(1, (t - t0) / dur);
    el.textContent = Math.round(meta * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(paso);
  };
  el.textContent = "0";
  requestAnimationFrame(paso);
};

/* ---------- Aparición al hacer scroll ---------- */
const revelables = $$(".reveal");
if ("IntersectionObserver" in window) {
  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      const hermanos = $$(".reveal", e.target.parentElement).filter((x) => x.parentElement === e.target.parentElement);
      const k = Math.max(0, hermanos.indexOf(e.target));
      e.target.style.transitionDelay = Math.min(k, 5) * 70 + "ms";
      e.target.classList.add("is-in");
      $$("[data-cuenta]", e.target).forEach(contar);
      obs.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  revelables.forEach((el) => obs.observe(el));
} else {
  revelables.forEach((el) => el.classList.add("is-in"));
}
