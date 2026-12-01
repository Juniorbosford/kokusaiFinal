/* Kokusai-OS: relógio da barra, janela (minimizar/maximizar/fechar), dock e tela de inicialização. */
(function () {
  "use strict";

  const BOOT_KEY = "kokusai-boot";
  const MAX_KEY = "kokusai-window-max";
  const store = {
    get(area, key) { try { return window[area].getItem(key); } catch (e) { return null; } },
    set(area, key, value) { try { window[area].setItem(key, value); } catch (e) { /* navegador sem armazenamento */ } },
    del(area, key) { try { window[area].removeItem(key); } catch (e) { /* idem */ } },
  };

  /* Login: qualquer entrada (senha ou troca de conta aberta) marca que o painel deve "inicializar". */
  if (document.body.classList.contains("login-page")) {
    document.addEventListener("submit", () => store.set("sessionStorage", BOOT_KEY, "1"), true);
    return;
  }

  /* Relógio da barra superior */
  const clock = document.getElementById("nkClock");
  if (clock) {
    const fmtDay = new Intl.DateTimeFormat("pt-BR", { weekday: "short" });
    const fmtTime = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });
    const tick = () => {
      const now = new Date();
      clock.textContent = `${fmtDay.format(now)}, ${fmtTime.format(now)}`;
      clock.dateTime = now.toISOString();
    };
    tick();
    setInterval(tick, 15000);
  }

  /* Janela */
  const win = document.getElementById("nkWindow");
  const body = document.body;
  if (win) {
    if (store.get("localStorage", MAX_KEY) === "1") body.classList.add("nk-max");
    const setHidden = (hidden) => {
      body.classList.toggle("nk-hidden", hidden);
      syncDock();
    };
    win.querySelectorAll("[data-window]").forEach((button) => {
      button.addEventListener("click", () => {
        const action = button.dataset.window;
        if (action === "max") {
          const on = !body.classList.contains("nk-max");
          body.classList.toggle("nk-max", on);
          store.set("localStorage", MAX_KEY, on ? "1" : "0");
        } else {
          setHidden(true);
        }
      });
    });
    // Duplo clique na barra de título também maximiza, como num desktop.
    win.querySelector(".nk-titlebar")?.addEventListener("dblclick", (event) => {
      if (event.target.closest("button")) return;
      win.querySelector('[data-window="max"]')?.click();
    });

    /* Dock: abre a janela na seção escolhida */
    const dock = document.querySelector(".nk-dock");
    function syncDock() {
      if (!dock) return;
      const active = document.querySelector(".nav-link.active")?.dataset.target;
      const hidden = body.classList.contains("nk-hidden");
      dock.querySelectorAll("[data-dock]").forEach((btn) => {
        btn.classList.toggle("active", !hidden && btn.dataset.dock === active);
      });
    }
    dock?.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-dock]");
      if (!btn) return;
      setHidden(false);
      document.querySelector(`.nav-link[data-target="${btn.dataset.dock}"]`)?.click();
      syncDock();
    });
    const nav = document.querySelector(".nav");
    if (nav) new MutationObserver(syncDock).observe(nav, { subtree: true, attributes: true, attributeFilter: ["class"] });
    syncDock();
  }

  /* Tela de inicialização: só logo depois de entrar, enquanto os dados da primeira carga chegam. */
  const boot = document.getElementById("nkBoot");
  if (!boot || store.get("sessionStorage", BOOT_KEY) !== "1") return;
  store.del("sessionStorage", BOOT_KEY);

  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const canWrite = body.dataset.canWrite === "true";
  const text = (id) => (document.getElementById(id)?.textContent || "").trim();
  const STAGES = [
    {
      step: "Etapa 1 · Conexão segura",
      title: "Autenticando acesso",
      sub: "Validando o operador no sistema da Nekutai",
      lines: [
        ["verificando sessão do operador", () => "autorizado"],
        ["abrindo canal com a Nekutai", () => "estável"],
        ["checando permissões da Kokusai", () => (canWrite ? "acesso total" : "somente leitura")],
      ],
    },
    {
      step: "Etapa 2 · Livro-caixa",
      title: "Carregando movimentações",
      sub: "Compras, vendas e saldo da season",
      wait: true,
      lines: [
        ["sincronizando planilha de vendas", () => text("statVendas") || "ok"],
        ["conferindo compras com as famílias", () => text("statCompras") || "ok"],
        ["fechando saldo da season", () => text("statSaldo") || "pronto"],
      ],
    },
    {
      step: "Etapa 3 · Operações",
      title: "Preparando o painel",
      sub: "Encomendas, produtos e craft da semana",
      lines: [
        ["lendo encomendas abertas", () => text("statEncomendas") || "ok"],
        ...(document.getElementById("statMetasPagas") ? [["consultando salas de meta", () => `${text("statMetasPagas") || 0} pagas`]] : []),
        ["conferindo catálogo de produtos", () => "ok"],
        ["montando catálogo de craft", () => "pronto"],
      ],
    },
  ];

  const el = {
    step: document.getElementById("nkBootStep"),
    title: document.getElementById("nkBootTitle"),
    sub: document.getElementById("nkBootSub"),
    lines: document.getElementById("nkBootLines"),
    bar: document.getElementById("nkBootBar"),
    pct: document.getElementById("nkBootPct"),
  };
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, reduce ? Math.min(ms, 60) : ms));
  const firstLoad = Promise.race([
    Promise.resolve(window.kokusaiFirstLoad).then(() => "ok", () => "falha"),
    new Promise((resolve) => setTimeout(() => resolve("lento"), 9000)),
  ]);

  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    boot.classList.add("is-leaving");
    body.classList.remove("nk-booting");
    setTimeout(() => { boot.hidden = true; }, reduce ? 0 : 450);
  }
  document.getElementById("nkBootSkip")?.addEventListener("click", finish);
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") finish(); });

  async function run() {
    for (const stage of STAGES) {
      if (finished) return;
      el.step.textContent = stage.step;
      el.title.textContent = stage.title;
      el.sub.textContent = stage.sub;
      el.lines.textContent = "";
      el.bar.style.width = "0%";
      el.pct.textContent = "0%";
      let loadState = "ok";
      for (let i = 0; i < stage.lines.length; i += 1) {
        const [label, result] = stage.lines[i];
        const li = document.createElement("li");
        li.textContent = `${label}... `;
        el.lines.appendChild(li);
        await sleep(320);
        if (stage.wait && i === 0) loadState = await firstLoad;
        const b = document.createElement("b");
        if (stage.wait && loadState !== "ok") {
          b.textContent = loadState === "lento" ? "ainda carregando" : "falhou, tente Atualizar";
          b.className = "warn";
        } else {
          b.textContent = result();
        }
        li.appendChild(b);
        const pct = Math.round(((i + 1) / stage.lines.length) * 100);
        el.bar.style.width = `${pct}%`;
        el.pct.textContent = `${pct}%`;
        await sleep(200);
      }
      await sleep(380);
    }
    finish();
  }

  body.classList.add("nk-booting");
  boot.hidden = false;
  run();
})();
