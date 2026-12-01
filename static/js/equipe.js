/* Aba Equipe (só a conta Kokusai): cria contas pessoais, gera nova senha e ativa/desativa. */
(function () {
  "use strict";

  const list = document.getElementById("staffList");
  const form = document.getElementById("staffAddForm");
  if (!list || !form) return;

  const feedback = document.getElementById("staffFeedback");
  const secret = document.getElementById("staffSecret");
  const secretText = document.getElementById("staffSecretText");
  const secretCode = document.getElementById("staffSecretCode");
  const submit = document.getElementById("st_submit");
  const csrf = document.querySelector('meta[name="csrf-token"]')?.content || "";
  let cache = [];

  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function say(message, isError) {
    feedback.textContent = message || "";
    feedback.hidden = !message;
    feedback.classList.toggle("error", !!isError);
    feedback.classList.toggle("success", !isError);
  }

  function showSecret(label, password) {
    secretText.textContent = label;
    secretCode.textContent = password;
    secret.hidden = false;
  }

  async function request(url, method = "GET", body) {
    const headers = method === "GET" ? {} : { "X-CSRF-Token": csrf };
    if (body) headers["Content-Type"] = "application/json";
    const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined, credentials: "same-origin" });
    let data = {};
    try { data = await res.json(); } catch (error) { data = {}; }
    return { res, data };
  }

  function render() {
    const row = (item, actions) => `
      <div class="meta-member-row${item.active ? "" : " is-removed"}">
        <span class="meta-room-avatar">${esc(String(item.display_name || "?").slice(0, 1).toUpperCase())}</span>
        <div class="meta-member-info">
          <strong>${esc(item.display_name)}</strong>
          <small>@${esc(item.username)} · ${esc(item.role_label)}</small>
        </div>
        <div class="meta-member-actions">${actions}</div>
      </div>`;
    const active = cache.filter((item) => item.active);
    const inactive = cache.filter((item) => !item.active);
    const activeRows = active.length
      ? active.map((item) => row(item, `
          <button type="button" class="ghost-btn" data-staff-reset="${esc(item.id)}">Nova senha</button>
          <button type="button" class="danger-btn" data-staff-off="${esc(item.id)}">Desativar</button>`)).join("")
      : `<div class="meta-empty-state">Nenhuma outra conta cadastrada.</div>`;
    const inactiveRows = inactive.length
      ? `<p class="meta-members-subtitle">Desativadas (${inactive.length})</p>` + inactive.map((item) => row(item, `
          <button type="button" class="ghost-btn" data-staff-on="${esc(item.id)}">Reativar</button>`)).join("")
      : "";
    // A conta Kokusai vem da configuração do servidor: aparece na lista, mas não pode ser desativada.
    const master = row({ display_name: "Kokusai", username: "kokusai", role_label: "Conta principal · não pode ser desativada", active: true }, "");
    list.innerHTML = `<p class="meta-members-subtitle">Ativas (${active.length + 1})</p>${master}${activeRows}${inactiveRows}`;
  }

  async function load() {
    const { res, data } = await request("/api/equipe");
    if (!res.ok) {
      list.textContent = data.error || "Não foi possível carregar a equipe.";
      return;
    }
    cache = Array.isArray(data.equipe) ? data.equipe : [];
    render();
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    secret.hidden = true;
    submit.disabled = true;
    say("Criando conta...");
    try {
      const { res, data } = await request("/api/equipe", "POST", {
        display_name: document.getElementById("st_display_name").value.trim(),
        username: document.getElementById("st_username").value.trim().toLowerCase(),
        role: document.getElementById("st_role").value,
      });
      say(data.message || data.error || (res.ok ? "Conta criada." : "Erro ao criar a conta."), !res.ok);
      if (res.ok) {
        form.reset();
        if (data.senha_provisoria) showSecret(`Senha provisória de ${data.membro.display_name} (usuário ${data.membro.username}):`, data.senha_provisoria);
        await load();
      }
    } catch (error) {
      say(`Falha ao criar: ${error.message}`, true);
    } finally {
      submit.disabled = false;
    }
  });

  list.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-staff-reset], [data-staff-off], [data-staff-on]");
    if (!button) return;
    const id = button.dataset.staffReset || button.dataset.staffOff || button.dataset.staffOn;
    const item = cache.find((entry) => entry.id === id);
    const name = item ? item.display_name : "esta pessoa";
    secret.hidden = true;
    button.disabled = true;
    try {
      let result;
      if (button.dataset.staffReset) {
        result = await request(`/api/equipe/${encodeURIComponent(id)}/redefinir-senha`, "POST");
        if (result.res.ok && result.data.senha_provisoria) showSecret(`Nova senha provisória de ${name}:`, result.data.senha_provisoria);
      } else {
        result = await request(`/api/equipe/${encodeURIComponent(id)}/ativo`, "POST", { active: !!button.dataset.staffOn });
      }
      say(result.data.message || result.data.error || "", !result.res.ok);
      await load();
    } catch (error) {
      say(`Falha: ${error.message}`, true);
    } finally {
      button.disabled = false;
    }
  });

  document.getElementById("staffSecretCopy")?.addEventListener("click", () => {
    navigator.clipboard?.writeText(secretCode.textContent || "").then(() => say("Senha copiada."), () => {});
  });
  document.getElementById("staffSecretClose")?.addEventListener("click", () => {
    secret.hidden = true;
    secretCode.textContent = "";
  });

  load();
})();
