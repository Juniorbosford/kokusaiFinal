const navLinks = document.querySelectorAll(".nav-link");
const views = document.querySelectorAll(".view");
const canWrite = document.body.dataset.canWrite === "true";
const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || "";

const VIEW_TITLES = {
  dashboard:"Visão geral",
  movimentacoes:"Compras e vendas",
  encomendas:"Encomendas",
  relatorios:"Relatórios",
  reunioes:"Reuniões",
  familias:"Famílias",
  produtos:"Produtos",
  metas:"Salas de Meta",
  "registro-bau":"Registro Baú",
  craft:"Craft",
  equipe:"Equipe",
};

function csrfHeaders(headers = {}){
  return csrfToken ? {...headers, "X-CSRF-Token": csrfToken} : headers;
}

function activateView(target){
  navLinks.forEach(btn => btn.classList.toggle("active", btn.dataset.target === target));
  views.forEach(view => view.classList.toggle("active", view.id === target));
  const title = VIEW_TITLES[target] || VIEW_TITLES.dashboard;
  setText("topbarTitle", title);
  document.title = `${title} | Kokusai`;
  window.scrollTo({top:0, behavior:"smooth"});
  // Na janela do Kokusai-OS (desktop) quem rola é o conteúdo, não a página.
  document.querySelector(".main-content")?.scrollTo({top:0});
  // No celular o menu vira uma faixa horizontal: centraliza o item ativo para ele não ficar escondido.
  const nav = document.querySelector(".nav");
  const activeLink = nav?.querySelector(".nav-link.active");
  if(nav && activeLink && nav.scrollWidth > nav.clientWidth){
    const offset = activeLink.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft;
    nav.scrollTo({left:Math.max(0, offset - (nav.clientWidth - activeLink.offsetWidth) / 2), behavior:"smooth"});
  }
}

function syncDisclosurePanel(panel, open){
  if(!panel) return;
  panel.classList.toggle("is-collapsed", !open);
  const button = panel.querySelector(":scope > .panel-head .panel-disclosure-toggle");
  if(!button) return;
  button.setAttribute("aria-expanded", String(open));
  button.classList.toggle("active", open);
  const label = button.querySelector(".panel-disclosure-label");
  if(label) label.textContent = open ? "Recolher" : (panel.dataset.disclosureLabel || "Abrir");
  const symbol = button.querySelector(".panel-disclosure-symbol");
  if(symbol) symbol.textContent = open ? "−" : "+";
}

function initializeDisclosurePanels(){
  document.querySelectorAll("[data-disclosure-panel]").forEach(panel => {
    const head = panel.querySelector(":scope > .panel-head");
    if(!head || head.querySelector(".panel-disclosure-toggle")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "panel-disclosure-toggle";
    button.innerHTML = '<span class="panel-disclosure-symbol" aria-hidden="true">+</span><span class="panel-disclosure-label"></span>';
    head.appendChild(button);
    const startsOpen = panel.dataset.disclosureOpen === "true";
    syncDisclosurePanel(panel, startsOpen);
    button.addEventListener("click", () => syncDisclosurePanel(panel, panel.classList.contains("is-collapsed")));
  });
}

function setDisclosurePanelOpen(panelId, open = true, scroll = false){
  const panel = document.getElementById(panelId);
  if(!panel) return;
  syncDisclosurePanel(panel, open);
  if(scroll) requestAnimationFrame(() => panel.scrollIntoView({behavior:"smooth", block:"start"}));
}

navLinks.forEach(link => {
  link.addEventListener("click", () => activateView(link.dataset.target));
});
document.addEventListener("click", event => {
  const button = event.target.closest("[data-goto]");
  if(button) activateView(button.dataset.goto);
});

const refreshBtn = document.getElementById("refreshBtn");
const movForm = document.getElementById("movForm");
const movFamiliaSelect = document.getElementById("m_familia_id");
const movAvulsoInput = document.getElementById("m_avulso");
const movAvulsoField = document.getElementById("m_avulso_field");
const movFeedback = document.getElementById("movFeedback");
const movTable = document.getElementById("movTable");
let movTipo = "venda";
let movFiltro = "all";
let comprasCache = [];
let vendasCache = [];
const encomendaForm = document.getElementById("encomendaForm");
const encomendaFamiliaSelect = document.getElementById("e_familia_id");
const encomendaFamilySummary = document.getElementById("e_family_summary");
const encomendaSubmitBtn = document.getElementById("encomendaSubmitBtn");
const encomendaCancelEditBtn = document.getElementById("encomendaCancelEditBtn");
const reuniaoForm = document.getElementById("reuniaoForm");
const encomendaFeedback = document.getElementById("encomendaFeedback");
const reuniaoFeedback = document.getElementById("reuniaoFeedback");
const reuniaoSubmitBtn = document.getElementById("reuniaoSubmitBtn");
const reuniaoCancelEditBtn = document.getElementById("reuniaoCancelEditBtn");
let reuniaoEmEdicaoId = null;
let reunioesCache = [];
const familiaForm = document.getElementById("familiaForm");
const familiaFeedback = document.getElementById("familiaFeedback");
const familiaSubmitBtn = document.getElementById("familiaSubmitBtn");
const familiaCancelEditBtn = document.getElementById("familiaCancelEditBtn");
const toggleFamilyContactBtn = document.getElementById("toggleFamilyContact");
const toggleFamilyContact2Btn = document.getElementById("toggleFamilyContact2");
const familiasGrid = document.getElementById("familiasGrid");
const familiasDatalist = document.getElementById("familiasDatalist");
let familiaEmEdicaoId = null;
let familiasCache = [];
const encomendasTable = document.getElementById("encomendasTable");
const encomendasBusca = document.getElementById("encomendasBusca");
const encomendasOrdenacao = document.getElementById("encomendasOrdenacao");
const encomendasDataInicio = document.getElementById("encomendasDataInicio");
const encomendasDataFim = document.getElementById("encomendasDataFim");
const encomendasLimparFiltros = document.getElementById("encomendasLimparFiltros");
const encomendasFilterCount = document.getElementById("encomendasFilterCount");
const encomendasAdvancedToggle = document.getElementById("encomendasAdvancedToggle");
const encomendasAdvancedFilters = document.getElementById("encomendasAdvancedFilters");
const encomendasQuickFilters = document.querySelectorAll("[data-order-filter]");
const relatorioMes = document.getElementById("relatorioMes");
const relatorioGerarBtn = document.getElementById("relatorioGerarBtn");
const relatorioDownloadBtn = document.getElementById("relatorioDownloadBtn");
const relatorioFeedback = document.getElementById("relatorioFeedback");
const relatorioTable = document.getElementById("relatorioTable");
const relatorioPodio = document.getElementById("relatorioPodio");
let ultimoRelatorio = null;
let encomendaEmEdicaoId = null;
// true quando o formulário está corrigindo uma encomenda já entregue (baixada).
let encomendaEdicaoEntregue = false;
let encomendasEntreguesCache = [];
let encomendasCache = [];
let encomendasFiltroAtivo = "all";
const reunioesGrid = document.getElementById("reunioesGrid");
const metasFeedback = document.getElementById("metasFeedback");
const metaRoomsGrid = document.getElementById("metaRoomsGrid");
const metaRoomsSearch = document.getElementById("metaRoomsSearch");
const metaRoomDetail = document.getElementById("metaRoomDetail");
const finalizeMetaWeekBtn = document.getElementById("finalizeMetaWeekBtn");
const metaCycleStatus = document.getElementById("metaCycleStatus");
const metaCycleDeadline = document.getElementById("metaCycleDeadline");
const metaReviewConfirm = document.getElementById("metaReviewConfirm");
const metaReviewConfirmIcon = document.getElementById("metaReviewConfirmIcon");
const metaReviewConfirmTitle = document.getElementById("metaReviewConfirmTitle");
const metaReviewConfirmText = document.getElementById("metaReviewConfirmText");
const metaReviewConfirmCancel = document.getElementById("metaReviewConfirmCancel");
const metaReviewConfirmSubmit = document.getElementById("metaReviewConfirmSubmit");
const familyDeleteConfirm = document.getElementById("familyDeleteConfirm");
const familyDeleteConfirmTitle = document.getElementById("familyDeleteConfirmTitle");
const familyDeleteConfirmText = document.getElementById("familyDeleteConfirmText");
const familyDeleteConfirmName = document.getElementById("familyDeleteConfirmName");
const familyDeleteConfirmInput = document.getElementById("familyDeleteConfirmInput");
const familyDeleteConfirmCancel = document.getElementById("familyDeleteConfirmCancel");
const familyDeleteConfirmSubmit = document.getElementById("familyDeleteConfirmSubmit");
let metaRoomsCache = [];
let selectedMetaRoomUserId = null;
let activeMetaWeek = null;
let pendingMetaReview = null;
let metaConfirmPreviousFocus = null;
let pendingFamilyDelete = null;
let familyDeletePreviousFocus = null;
const craftForm = document.getElementById("craftForm");
const craftInputsBox = document.getElementById("craftInputs");
const craftTable = document.getElementById("craftTable");
const recipeGrid = document.getElementById("recipeGrid");
const craftFeedback = document.getElementById("craftFeedback");
const clearCraftBtn = document.getElementById("clearCraftBtn");

// Crafts cadastrados pelo kokusai (vêm de /api/craft/receitas).
let craftRecipes = [];
const craftQuantities = {};

const craftInventory = {};

function currency(value){
  return new Intl.NumberFormat("pt-BR", {style:"currency", currency:"BRL"}).format(Number(value || 0));
}

function dirtyMoneyPercentage(value){
  const parsed = Number(String(value ?? "").replace(",", "."));
  if(!Number.isFinite(parsed)) return 30;
  return Math.min(30, Math.max(1, parsed));
}

function percentLabel(value){
  return new Intl.NumberFormat("pt-BR", {maximumFractionDigits:2}).format(dirtyMoneyPercentage(value));
}

function moneyPricing(baseValue, moneyType, dirtyPercentage = 30){
  const base = Math.max(0, Number(baseValue || 0));
  const dirty = String(moneyType || "").trim().toLowerCase() === "dinheiro sujo";
  const percentage = dirty ? dirtyMoneyPercentage(dirtyPercentage) : 0;
  const surcharge = dirty ? Math.round((base * (percentage / 100) + Number.EPSILON) * 100) / 100 : 0;
  return {base, surcharge, total:Math.round((base + surcharge + Number.EPSILON) * 100) / 100, dirty, percentage};
}

function moneyTypeBadge(value, dirtyPercentage = 30){
  const dirty = String(value || "").trim().toLowerCase() === "dinheiro sujo";
  return `<span class="money-type-badge ${dirty ? "dirty" : ""}">${dirty ? `Dinheiro sujo +${percentLabel(dirtyPercentage)}%` : "Dinheiro limpo"}</span>`;
}

function renderMoneyPreview(totalId, detailId, baseValue, moneyType, dirtyPercentage = 30){
  const pricing = moneyPricing(baseValue, moneyType, dirtyPercentage);
  setText(totalId, currency(pricing.total));
  setText(detailId, pricing.dirty
    ? `${currency(pricing.base)} + ${currency(pricing.surcharge)} (${percentLabel(pricing.percentage)}%)`
    : "Dinheiro limpo — sem acréscimo");
  document.getElementById(totalId)?.closest(".money-calc-box")?.classList.toggle("dirty", pricing.dirty);
  return pricing;
}

function syncDirtyPercentageField(moneyTypeId, fieldId, percentageId){
  const dirty = inputValue(moneyTypeId).trim().toLowerCase() === "dinheiro sujo";
  const field = document.getElementById(fieldId);
  const input = document.getElementById(percentageId);
  if(field) field.hidden = !dirty;
  if(input){
    input.disabled = !dirty;
    input.required = dirty;
    if(dirty && String(input.value).trim() === "") input.value = "30";
  }
  return dirty ? dirtyMoneyPercentage(input?.value) : 0;
}

function escapeHtml(value){
  return String(value ?? "")
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;")
    .replace(/\"/g,"&quot;")
    .replace(/'/g,"&#039;");
}

function normalizeFamilyFlyerKey(value){
  const key = String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return key;
}

function setFeedback(el, msg, isError=false){
  if(!el) return;
  el.textContent = msg;
  el.hidden = !msg;
  el.classList.toggle("error", isError);
  el.classList.toggle("success", !isError);
}

function updateLastSync(){
  const lastSync = document.getElementById("lastSync");
  if(!lastSync) return;
  const now = new Date();
  lastSync.textContent = `Atualizado às ${now.toLocaleTimeString("pt-BR", {hour:"2-digit", minute:"2-digit"})}`;
}

function deliveryBadge(value){
  const normalized = String(value || "Não").trim().toLowerCase();
  const delivered = normalized === "sim";
  return `<span class="status-badge ${delivered ? "success" : "pending"}">${delivered ? "SIM" : "NÃO"}</span>`;
}

function deliveryControl(item){
  const delivered = String(item.entregue || "Não").trim().toLowerCase() === "sim";
  if(!canWrite) return delivered ? deliveryBadge("Sim") : deliveryBadge("Não");

  return `<div class="delivery-actions">
    <button type="button" class="delivery-edit-btn" data-editar-encomenda="${escapeHtml(item.id)}">Editar</button>
    <button type="button" class="delivery-confirm-btn" data-encomenda-entrega="${escapeHtml(item.id)}" data-encomenda-choice="Sim">
      ${delivered ? "Mover para Vendas" : "Confirmar entrega"}
    </button>
    <button type="button" class="delivery-cancel-btn" data-cancelar-encomenda="${escapeHtml(item.id)}">Cancelar encomenda</button>
  </div>`;
}

function paymentBadge(value){
  const normalized = String(value || "Não").trim().toLowerCase();
  const isPaid = normalized === "sim";
  return `<span class="status-badge ${isPaid ? "success" : "pending"}">${isPaid ? "SIM" : "NÃO"}</span>`;
}

function updateMetaCounters(total=0, pagos=0, pendentes=0, confirmados=0, semanaLabel="--", naoPagos=0){
  setText("metaTotal", integer(total));
  setText("metaPagas", integer(pagos));
  setText("metaPendentes", integer(pendentes));
  setText("metaNaoPagas", integer(naoPagos));
  setText("statMetasPagas", integer(pagos));
  setText("statMetasPendentes", integer(pendentes));
  setText("metaSemanaAtual", semanaLabel || "--");
  setText("metaProgresso", `${integer(confirmados)}/${integer(total)} pagos`);
}

async function parseResponse(res){
  const text = await res.text();
  if(!text) return {};
  try{
    return JSON.parse(text);
  }catch{
    return { error: text };
  }
}

async function fetchJson(url, options = {}){
  const res = await fetch(url, options);
  return { res, data: await parseResponse(res) };
}

function inputValue(id){
  return document.getElementById(id)?.value ?? "";
}

function setText(id, value){
  const el = document.getElementById(id);
  if(el) el.textContent = value;
}

function applyResponsiveTableLabels(tbody){
  const table = tbody?.closest("table");
  if(!table) return;

  const labels = Array.from(table.querySelectorAll("thead th"))
    .map(header => header.textContent.trim());

  tbody.querySelectorAll("tr").forEach(row => {
    const cells = Array.from(row.children).filter(cell => cell.tagName === "TD");
    if(cells.length === 1 && Number(cells[0].colSpan) > 1){
      cells[0].classList.add("table-message");
      return;
    }
    cells.forEach((cell, index) => {
      cell.dataset.label = labels[index] || "";
    });
  });
}

function setTableContent(tbody, html){
  if(!tbody) return;
  tbody.innerHTML = html;
  applyResponsiveTableLabels(tbody);
}

function onInput(id, handler){
  document.getElementById(id)?.addEventListener("input", handler);
}

["m_tipo_dinheiro", "m_percentual_dinheiro_sujo"].forEach(id => onInput(id, updatePreviewMov));
onInput("e_tipo_dinheiro", updatePreviewEncomenda);
onInput("e_percentual_dinheiro_sujo", updatePreviewEncomenda);

function updatePreviewMov(){
  let base = 0;
  movItemCards().forEach(card => {
    const qtd = Number(card.querySelector("[data-mov-qty]")?.value || 0);
    const valor = Number(card.querySelector("[data-mov-val]")?.value || 0);
    const subtotal = qtd > 0 && valor >= 0 ? qtd * valor : 0;
    base += subtotal;
    const label = card.querySelector("[data-mov-subtotal]");
    if(label) label.textContent = currency(subtotal);
  });
  const moneyType = inputValue("m_tipo_dinheiro");
  const percentage = syncDirtyPercentageField("m_tipo_dinheiro", "m_percentual_field", "m_percentual_dinheiro_sujo");
  renderMoneyPreview("previewMovTotal", "previewMovDetalhe", base, moneyType, percentage);
}

/* ===== Itens de uma compra/venda (vários produtos no mesmo registro) ===== */
function movItemCards(){
  return Array.from(document.querySelectorAll("#m_items [data-mov-item]"));
}

function findMovItemCard(nome){
  const key = normalizeFamilyFlyerKey(nome);
  return movItemCards().find(card => normalizeFamilyFlyerKey(card.dataset.movItem) === key);
}

function catalogProductByName(nome){
  const key = normalizeFamilyFlyerKey(nome);
  return produtosCatalogo.find(item => normalizeFamilyFlyerKey(item.nome) === key);
}

function syncMovItemsUi(){
  const selected = new Set(movItemCards().map(card => normalizeFamilyFlyerKey(card.dataset.movItem)));
  document.querySelectorAll("#m_quick_products [data-quick-produto]").forEach(chip => {
    const item = produtosCatalogo.find(produto => produto.id === chip.dataset.quickProduto);
    const active = Boolean(item && selected.has(normalizeFamilyFlyerKey(item.nome)));
    chip.classList.toggle("active", active);
    chip.setAttribute("aria-pressed", String(active));
  });
  const box = document.getElementById("m_items");
  const empty = document.getElementById("m_items_empty");
  if(box && !empty){
    box.insertAdjacentHTML("afterbegin", '<div class="family-empty order-pick-empty" id="m_items_empty">Nenhum produto escolhido.</div>');
  }
  const emptyEl = document.getElementById("m_items_empty");
  if(emptyEl) emptyEl.hidden = selected.size > 0;
  updatePreviewMov();
}

function addMovItem(nome, {focus = true} = {}){
  const box = document.getElementById("m_items");
  const clean = String(nome || "").trim().replace(/\s+/g, " ");
  if(!box || !clean) return;
  const existing = findMovItemCard(clean);
  if(existing){
    existing.querySelector("[data-mov-qty]")?.focus();
    return;
  }
  const produto = catalogProductByName(clean);
  const displayName = produto ? produto.nome : clean;
  // O preço do catálogo é o nosso preço de venda; numa compra o valor é digitado.
  const price = movTipo === "venda" && produto && Number(produto.preco) > 0 ? String(produtoPrecoFinal(produto)) : "";
  const slug = `${tempItemSlug(displayName)}_${Date.now().toString(36)}`;
  box.insertAdjacentHTML("beforeend", `<div class="order-item-card" data-mov-item="${escapeHtml(displayName)}">
      <div class="order-item-title">
        <strong>${productIconHtml(displayName)}${escapeHtml(displayName)}</strong>
        <span class="order-item-title-side">
          <span data-mov-subtotal>R$ 0,00</span>
          <button type="button" class="order-item-remove" data-mov-remove title="Tirar do registro" aria-label="Tirar ${escapeHtml(displayName)} do registro">✕</button>
        </span>
      </div>
      <div class="order-item-fields">
        <label for="m_item_${slug}_qtd">Quantidade
          <input id="m_item_${slug}_qtd" data-mov-qty type="number" min="1" step="1" placeholder="0" required />
        </label>
        <label for="m_item_${slug}_val">Valor unitário
          <input id="m_item_${slug}_val" data-mov-val type="number" min="0" step="0.01" placeholder="0,00" value="${escapeHtml(price)}" required />
        </label>
      </div>
    </div>`);
  syncMovItemsUi();
  if(focus) findMovItemCard(displayName)?.querySelector("[data-mov-qty]")?.focus();
}

function removeMovItem(nome){
  findMovItemCard(nome)?.remove();
  syncMovItemsUi();
}

function clearMovItems(){
  movItemCards().forEach(card => card.remove());
  syncMovItemsUi();
}

function addTypedMovItem(){
  const input = document.getElementById("m_produto");
  if(!input) return;
  const nome = input.value.trim();
  if(!nome){
    input.focus();
    return;
  }
  addMovItem(nome);
  input.value = "";
}

// Sugestões do campo "Outro item": catálogo + itens já registrados em compras e vendas,
// para não surgirem grafias diferentes do mesmo item.
function renderMovProdutosDatalist(){
  const list = document.getElementById("movProdutosDatalist");
  if(!list) return;
  const names = new Map();
  const source = movTipo === "compra"
    ? comprasCache.map(item => item.produto)
    : [...produtosCatalogo.map(item => item.nome), ...vendasCache.map(item => item.produto)];
  source
    .forEach(nome => {
      const clean = String(nome || "").trim();
      const key = normalizeFamilyFlyerKey(clean);
      if(clean && !names.has(key)) names.set(key, clean);
    });
  list.innerHTML = Array.from(names.values()).sort((a, b) => a.localeCompare(b, "pt-BR"))
    .map(nome => `<option value="${escapeHtml(nome)}"></option>`).join("");
}

document.getElementById("m_add_item")?.addEventListener("click", addTypedMovItem);
document.getElementById("m_produto")?.addEventListener("keydown", event => {
  if(event.key !== "Enter") return;
  event.preventDefault();
  addTypedMovItem();
});
document.getElementById("m_items")?.addEventListener("input", updatePreviewMov);
document.getElementById("m_items")?.addEventListener("click", event => {
  const remove = event.target.closest("[data-mov-remove]");
  if(!remove) return;
  const card = remove.closest("[data-mov-item]");
  if(card) removeMovItem(card.dataset.movItem);
});

function familyMarketInfo(family){
  const status = String(family?.mercado || "Aberto").trim();
  if(status === "Sem mercado") return {open:false, className:"no-market", label:"Sem mercado", detail:"Compras, vendas e encomendas bloqueadas"};
  if(status === "Em negociação") return {open:false, className:"negotiating", label:"Em negociação", detail:"Mercado ainda não estabelecido"};
  if(status === "Fechado") return {open:false, className:"closed", label:"Mercado fechado", detail:"Movimentações bloqueadas"};
  return {open:true, className:"open", label:"Mercado aberto", detail:"Movimentações liberadas"};
}

function familyOptionLabel(family){
  const market = familyMarketInfo(family);
  return `${family?.icone || "🤝"} ${family?.nome || "Família"}${market.open ? "" : ` (${market.label.toLowerCase()})`}`;
}

function renderFamilySelectionSummary(family, container){
  if(!container) return;
  if(!family){
    container.hidden = true;
    container.innerHTML = "";
    return;
  }
  const market = familyMarketInfo(family);
  container.hidden = false;
  container.className = `family-selection-summary field-full ${market.className}`;
  container.innerHTML = `
    <span class="family-selection-icon">${escapeHtml(family.icone || "🤝")}</span>
    <div><strong>${escapeHtml(family.nome || "Família")}</strong><small>Responsável pelo contato: ${escapeHtml(family.responsavel_contato || "A definir")}</small></div>
    <span class="family-selection-market">${escapeHtml(market.label)}</span>`;
}

function familyChipHtml(family, fallback = {}){
  const name = family?.nome || fallback.nome || "Família não vinculada";
  const icon = family?.icone || fallback.icone || "🤝";
  const responsible = family?.responsavel_contato || fallback.responsavel || "";
  const linked = Boolean(family?.id || fallback.linked);
  return `<span class="order-family-chip ${linked ? "" : "unlinked"}"><span class="order-family-icon">${escapeHtml(icon)}</span><span class="order-family-text"><strong>${escapeHtml(name)}</strong>${responsible ? `<small>Contato: ${escapeHtml(responsible)}</small>` : ""}</span></span>`;
}

function syncMovFamilyField(){
  if(!movFamiliaSelect || !movAvulsoInput) return;
  const linked = Boolean(familiasCache.find(item => item.id === movFamiliaSelect.value));
  movAvulsoInput.required = !linked;
  movAvulsoInput.disabled = linked;
  if(movAvulsoField) movAvulsoField.hidden = linked;
}

const MOV_LABELS = {
  venda:{familia:"Família que comprou", avulso:"Quem comprou", avulsoPlaceholder:"Nome de quem comprou", responsavel:"Quem vendeu (Kokusai)", submit:"Salvar venda",
    itemPlaceholder:"Outro item fora do catálogo", help:"Clique nos produtos para incluir no registro, cada um com quantidade e valor. Clique de novo para tirar."},
  compra:{familia:"Família que vendeu", avulso:"Quem vendeu", avulsoPlaceholder:"Nome do fornecedor", responsavel:"Quem pediu (Kokusai)", submit:"Salvar compra",
    itemPlaceholder:"Item comprado", help:"Digite o item e aperte Enter ou Adicionar. Dá para pôr vários itens, cada um com quantidade e valor."},
};

// Registro já lançado sendo editado ({tipo, id, familiaId}) ou null.
let movEdicao = null;

function setMovTipo(tipo){
  movTipo = tipo === "compra" ? "compra" : "venda";
  const labels = MOV_LABELS[movTipo];
  document.querySelectorAll("[data-mov-type]").forEach(button => {
    if(button.tagName !== "BUTTON") return;
    const active = button.dataset.movType === movTipo;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  if(movForm) movForm.dataset.movType = movTipo;
  setText("m_familia_label", labels.familia);
  setText("m_avulso_label", labels.avulso);
  setText("m_responsavel_label", labels.responsavel);
  setText("movSubmitBtn", movEdicao ? "Salvar alteração" : labels.submit);
  setText("m_items_help", movEdicao ? "Corrija o produto, a quantidade, o valor ou o pagamento e salve. Se lançou como venda o que era compra (ou o contrário), troque em Venda/Compra acima." : labels.help);
  if(movAvulsoInput) movAvulsoInput.placeholder = labels.avulsoPlaceholder;
  const itemInput = document.getElementById("m_produto");
  if(itemInput) itemInput.placeholder = labels.itemPlaceholder;
  syncMovQuickProductsVisibility();
  renderMovProdutosDatalist();
  setFeedback(movFeedback, "");
}

// A Kokusai não compra os próprios produtos: os chips do catálogo só aparecem na venda.
function syncMovQuickProductsVisibility(){
  if(movForm) movForm.classList.toggle("mov-editing", Boolean(movEdicao));
  const chips = document.getElementById("m_quick_products");
  if(chips) chips.hidden = movTipo === "compra" || Boolean(movEdicao) || !chips.children.length;
  const addRow = document.getElementById("m_add_row");
  if(addRow) addRow.hidden = Boolean(movEdicao);
}

function resetMovForm(){
  const keepResponsavel = inputValue("m_responsavel");
  movEdicao = null;
  movForm?.reset();
  const responsavel = document.getElementById("m_responsavel");
  if(responsavel) responsavel.value = keepResponsavel;
  clearMovItems();
  const cancel = document.getElementById("movCancelEditBtn");
  if(cancel) cancel.hidden = true;
  setMovTipo(movTipo);
  syncMovFamilyField();
  updatePreviewMov();
}

function startMovEdit(tipo, id){
  const source = tipo === "venda" ? vendasCache : comprasCache;
  const item = source.find(entry => entry.id === id);
  if(!item || !movForm) return;
  movEdicao = {tipo, id, familiaId:String(item.familia_id || ""), data:item.data || "", encomenda:Boolean(tipo === "venda" && item.encomenda_id)};
  setMovTipo(tipo);
  clearMovItems();
  addMovItem(item.produto, {focus:false});
  const card = findMovItemCard(item.produto);
  if(card){
    card.querySelector("[data-mov-qty]").value = item.quantidade ?? "";
    card.querySelector("[data-mov-val]").value = item.valor_unitario ?? "";
  }
  const familiaId = String(item.familia_id || "");
  if(movFamiliaSelect){
    if(familiaId && !Array.from(movFamiliaSelect.options).some(option => option.value === familiaId)){
      movFamiliaSelect.insertAdjacentHTML("beforeend", `<option value="${escapeHtml(familiaId)}">${escapeHtml(`${item.familia_icone || "🤝"} ${item.familia_nome || "Família"}`)}</option>`);
    }
    movFamiliaSelect.value = familiaId;
  }
  if(movAvulsoInput) movAvulsoInput.value = familiaId ? "" : (tipo === "venda" ? item.quem_compra : item.quem_vendeu) || "";
  const responsavel = document.getElementById("m_responsavel");
  if(responsavel) responsavel.value = (tipo === "venda" ? item.quem_vende : item.quem_pediu) || "";
  const dirty = String(item.tipo_dinheiro || "").toLowerCase().includes("sujo");
  const tipoDinheiro = document.getElementById("m_tipo_dinheiro");
  if(tipoDinheiro) tipoDinheiro.value = dirty ? "Dinheiro sujo" : "Dinheiro limpo";
  const percentual = document.getElementById("m_percentual_dinheiro_sujo");
  if(percentual && dirty) percentual.value = item.percentual_dinheiro_sujo || 30;
  const observacao = document.getElementById("m_observacao");
  if(observacao) observacao.value = item.observacao || "";
  const cancel = document.getElementById("movCancelEditBtn");
  if(cancel) cancel.hidden = false;
  syncMovFamilyField();
  updatePreviewMov();
  setFeedback(movFeedback, `Editando ${tipo === "venda" ? "venda" : "compra"} de ${item.data || ""}.`);
  setDisclosurePanelOpen("movEntryPanel", true, true);
}

document.getElementById("movCancelEditBtn")?.addEventListener("click", () => {
  resetMovForm();
  setFeedback(movFeedback, "");
});

document.querySelectorAll("button[data-mov-type]").forEach(button => {
  button.addEventListener("click", () => {
    // Na edição, trocar Venda/Compra corrige um registro lançado no tipo errado
    // (ao salvar, ele sai de uma lista e entra na outra com a mesma data).
    if(movEdicao && movEdicao.encomenda && button.dataset.movType !== movEdicao.tipo){
      setFeedback(movFeedback, "Essa venda veio de uma encomenda entregue e não pode virar compra.", true);
      return;
    }
    setMovTipo(button.dataset.movType);
    if(movEdicao){
      setFeedback(movFeedback, movTipo === movEdicao.tipo
        ? `Editando ${movTipo} de ${movEdicao.data || ""}.`
        : `Este registro vai deixar de ser ${movEdicao.tipo} e passar a ser ${movTipo} quando você salvar.`);
    }
    setDisclosurePanelOpen("movEntryPanel", true);
  });
});
movFamiliaSelect?.addEventListener("change", syncMovFamilyField);
encomendaFamiliaSelect?.addEventListener("change", () => {
  const family = familiasCache.find(item => item.id === encomendaFamiliaSelect.value);
  renderFamilySelectionSummary(family, encomendaFamilySummary);
});

function updatePreviewEncomenda(){
  const moneyType = inputValue("e_tipo_dinheiro");
  const percentage = syncDirtyPercentageField("e_tipo_dinheiro", "e_percentual_field", "e_percentual_dinheiro_sujo");
  let tempBase = 0;
  tempOrderCards().forEach(card => {
    const base = Math.max(0, Number(card.querySelector("[data-temp-qty]")?.value || 0)) * Math.max(0, Number(card.querySelector("[data-temp-val]")?.value || 0));
    tempBase += base;
    const subtotal = card.querySelector("[data-temp-subtotal]");
    if(subtotal) subtotal.textContent = currency(moneyPricing(base, moneyType, percentage).total);
  });
  renderMoneyPreview("previewEncomendaValor", "previewEncomendaDetalhe", tempBase, moneyType, percentage);
}

function resetEncomendaForm(){
  encomendaEmEdicaoId = null;
  setEncomendaEdicaoEntregue(false);
  encomendaForm?.reset();
  renderFamilySelectionSummary(null, encomendaFamilySummary);
  renderTempOrderItems([], {keepTyped:false});
  updatePreviewEncomenda();
  if(encomendaSubmitBtn) encomendaSubmitBtn.textContent = "Salvar encomenda";
  if(encomendaCancelEditBtn) encomendaCancelEditBtn.hidden = true;
  setText("encomendaFormKicker", "Nova encomenda");
  setText("encomendaFormTitle", "Dados da encomenda");
}

function setEncomendaEdicaoEntregue(active){
  encomendaEdicaoEntregue = Boolean(active);
  const priorityCard = document.getElementById("e_prioridade_card");
  if(priorityCard) priorityCard.hidden = encomendaEdicaoEntregue;
  const deadline = document.getElementById("e_para_quando");
  if(deadline) deadline.required = !encomendaEdicaoEntregue;
}

function familyForOrder(item){
  const familyId = String(item?.familia_id || "").trim();
  if(familyId){
    const byId = familiasCache.find(family => family.id === familyId);
    if(byId) return byId;
  }
  const orderName = normalizeFamilyFlyerKey(item?.familia_nome || item?.quem_pediu);
  return familiasCache.find(family => normalizeFamilyFlyerKey(family.nome) === orderName) || null;
}

function orderDeadlineTimestamp(item){
  const rawValue = String(item?.prazo_iso || item?.para_quando || "").trim();
  if(!rawValue) return Number.NaN;
  const parsed = new Date(rawValue);
  return Number.isNaN(parsed.getTime()) ? Number.NaN : parsed.getTime();
}

function orderDeadlineInputValue(item){
  const rawValue = String(item?.prazo_iso || item?.para_quando || "").trim();
  const parsed = new Date(rawValue);
  if(!rawValue || Number.isNaN(parsed.getTime())) return "";
  const pad = value => String(value).padStart(2, "0");
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}T${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
}

function orderDeadlineHtml(item){
  const timestamp = orderDeadlineTimestamp(item);
  const fallback = item?.para_quando_exibicao || item?.para_quando || "Prazo não reconhecido";
  if(!Number.isFinite(timestamp)) return `<div class="order-deadline-cell"><strong>${escapeHtml(fallback)}</strong><small class="unknown">Sem ordenação automática</small></div>`;

  const deadline = new Date(timestamp);
  const label = item?.para_quando_exibicao || deadline.toLocaleString("pt-BR", {day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit"});
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const deadlineDay = new Date(deadline.getFullYear(), deadline.getMonth(), deadline.getDate());
  const dayDifference = Math.round((deadlineDay - today) / 86400000);
  let stateClass = "scheduled";
  let stateLabel = "Agendada";
  if(timestamp < now.getTime()){
    stateClass = "overdue";
    stateLabel = "Prazo vencido";
  }else if(dayDifference === 0){
    stateClass = "today";
    stateLabel = "Entrega hoje";
  }else if(dayDifference === 1){
    stateClass = "soon";
    stateLabel = "Entrega amanhã";
  }else if(dayDifference <= 3){
    stateClass = "soon";
    stateLabel = `Faltam ${dayDifference} dias`;
  }
  return `<div class="order-deadline-cell"><strong>${escapeHtml(label)}</strong><small class="${stateClass}">${escapeHtml(stateLabel)}</small></div>`;
}

function orderPriorityBadge(item, nearestRegularDeadline){
  if(Boolean(item?.prioridade)) return '<span class="order-priority-badge high"><span>!</span> Prioridade</span>';
  const timestamp = orderDeadlineTimestamp(item);
  if(Number.isFinite(timestamp) && timestamp === nearestRegularDeadline){
    return timestamp < Date.now()
      ? '<span class="order-priority-badge deadline"><span>◆</span> Prazo vencido</span>'
      : '<span class="order-priority-badge deadline"><span>◆</span> Próximo prazo</span>';
  }
  return '<span class="order-priority-badge normal">Normal</span>';
}

function orderCreatedTimestamp(value){
  const rawValue = String(value || "").trim();
  const brMatch = rawValue.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if(brMatch){
    return new Date(
      Number(brMatch[3]),
      Number(brMatch[2]) - 1,
      Number(brMatch[1]),
      Number(brMatch[4] || 0),
      Number(brMatch[5] || 0),
      Number(brMatch[6] || 0),
    ).getTime();
  }
  const parsed = new Date(rawValue);
  return Number.isNaN(parsed.getTime()) ? Number.NaN : parsed.getTime();
}

function orderDateBoundary(value, endOfDay = false){
  if(!value) return Number.NaN;
  const parsed = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00"}`);
  return Number.isNaN(parsed.getTime()) ? Number.NaN : parsed.getTime();
}

function compareOrderTimestamps(left, right, direction = 1){
  const leftValid = Number.isFinite(left);
  const rightValid = Number.isFinite(right);
  if(!leftValid && !rightValid) return 0;
  if(!leftValid) return 1;
  if(!rightValid) return -1;
  return (left - right) * direction;
}

function orderMatchesQuickFilter(item, nowTimestamp, todayStart, todayEnd){
  const deadline = orderDeadlineTimestamp(item);
  if(encomendasFiltroAtivo === "priority") return Boolean(item.prioridade);
  if(encomendasFiltroAtivo === "overdue") return Number.isFinite(deadline) && deadline < nowTimestamp;
  if(encomendasFiltroAtivo === "today") return Number.isFinite(deadline) && deadline >= todayStart && deadline <= todayEnd;
  if(encomendasFiltroAtivo === "next7"){
    const sevenDaysEnd = todayEnd + (6 * 86400000);
    return Number.isFinite(deadline) && deadline >= todayStart && deadline <= sevenDaysEnd;
  }
  if(encomendasFiltroAtivo === "undated") return !Number.isFinite(deadline);
  return true;
}

function filteredAndSortedOrders(){
  const searchTerm = normalizeFamilyFlyerKey(encomendasBusca?.value);
  const startDate = orderDateBoundary(encomendasDataInicio?.value);
  const endDate = orderDateBoundary(encomendasDataFim?.value, true);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const todayEnd = todayStart + 86400000 - 1;

  const filtered = encomendasCache.filter(item => {
    const family = familyForOrder(item);
    const searchable = normalizeFamilyFlyerKey([
      family?.nome,
      family?.responsavel_contato,
      item.familia_nome,
      item.familia_responsavel,
      item.quem_pediu,
      item.o_que_pediu,
      item.quem_negociou,
      item.observacao,
    ].filter(Boolean).join(" "));
    if(searchTerm && !searchable.includes(searchTerm)) return false;
    if(!orderMatchesQuickFilter(item, now.getTime(), todayStart, todayEnd)) return false;

    const deadline = orderDeadlineTimestamp(item);
    if(Number.isFinite(startDate) && (!Number.isFinite(deadline) || deadline < startDate)) return false;
    if(Number.isFinite(endDate) && (!Number.isFinite(deadline) || deadline > endDate)) return false;
    return true;
  });

  const sorting = encomendasOrdenacao?.value || "priority-deadline";
  return filtered.sort((left, right) => {
    const leftDeadline = orderDeadlineTimestamp(left);
    const rightDeadline = orderDeadlineTimestamp(right);
    const leftCreated = orderCreatedTimestamp(left.data);
    const rightCreated = orderCreatedTimestamp(right.data);

    if(sorting === "deadline-asc") return compareOrderTimestamps(leftDeadline, rightDeadline, 1) || compareOrderTimestamps(leftCreated, rightCreated, 1);
    if(sorting === "deadline-desc") return compareOrderTimestamps(leftDeadline, rightDeadline, -1) || compareOrderTimestamps(leftCreated, rightCreated, 1);
    if(sorting === "created-desc") return compareOrderTimestamps(leftCreated, rightCreated, -1);
    if(sorting === "created-asc") return compareOrderTimestamps(leftCreated, rightCreated, 1);
    if(sorting === "family-asc"){
      const leftName = familyForOrder(left)?.nome || left.familia_nome || left.quem_pediu || "";
      const rightName = familyForOrder(right)?.nome || right.familia_nome || right.quem_pediu || "";
      return String(leftName).localeCompare(String(rightName), "pt-BR", {sensitivity:"base"});
    }

    const priorityDifference = Number(Boolean(right.prioridade)) - Number(Boolean(left.prioridade));
    return priorityDifference || compareOrderTimestamps(leftDeadline, rightDeadline, 1) || compareOrderTimestamps(leftCreated, rightCreated, 1);
  });
}

function updateOrderFilterCount(visible){
  if(!encomendasFilterCount) return;
  const total = encomendasCache.length;
  encomendasFilterCount.textContent = visible === total
    ? `${total} ${total === 1 ? "encomenda" : "encomendas"}`
    : `${visible} de ${total} encomendas`;
}

function renderEncomendas(){
  if(!encomendasTable) return;
  const colspan = 9;
  const items = filteredAndSortedOrders();
  updateOrderFilterCount(items.length);
  if(!encomendasCache.length){
    setTableContent(encomendasTable, `<tr><td colspan="${colspan}">Nenhuma encomenda pendente.</td></tr>`);
    return;
  }
  if(!items.length){
    setTableContent(encomendasTable, `<tr><td colspan="${colspan}">Nenhuma encomenda encontrada com os filtros selecionados.</td></tr>`);
    return;
  }

  const regularDeadlines = items
    .filter(item => !Boolean(item.prioridade))
    .map(orderDeadlineTimestamp)
    .filter(Number.isFinite);
  const nearestRegularDeadline = regularDeadlines.length ? Math.min(...regularDeadlines) : Number.NaN;
  setTableContent(encomendasTable, items.map(item => {
    const family = familyForOrder(item);
    const familyName = family?.nome || item.familia_nome || item.quem_pediu || "Família não vinculada";
    const familyIcon = family?.icone || item.familia_icone || "🤝";
    const familyResponsible = family?.responsavel_contato || item.familia_responsavel || "";
    const linked = Boolean(family?.id || item.familia_id);
    const priority = Boolean(item.prioridade);
    const nextByDeadline = !priority && orderDeadlineTimestamp(item) === nearestRegularDeadline;
    const observation = String(item.observacao || "").trim();
    const detailsId = `order-details-${item.id}`;
    const observationButton = observation ? `
      <button class="order-observation-toggle" type="button" data-toggle-order-details="${escapeHtml(item.id)}" aria-expanded="false" aria-controls="${escapeHtml(detailsId)}">
        <span class="order-observation-icon">📝</span>
        <span class="order-details-label">Ver observação</span>
        <span class="order-details-arrow" aria-hidden="true">⌄</span>
      </button>` : "";
    const detailsRow = observation ? `
      <tr class="order-details-row" id="${escapeHtml(detailsId)}" data-order-details-row="${escapeHtml(item.id)}" hidden>
        <td colspan="${colspan}">
          <div class="order-details-panel">
            <div class="order-details-heading">
              <span class="order-details-heading-icon">📝</span>
              <div><small>Observação da encomenda</small><strong>${escapeHtml(familyName)}</strong></div>
              <button class="order-details-close" type="button" data-close-order-details="${escapeHtml(item.id)}">Fechar</button>
            </div>
            <p>${escapeHtml(observation)}</p>
            <div class="order-details-meta">
              <span><small>Pedido</small><strong>${escapeHtml(item.o_que_pediu || "—")}</strong></span>
              <span><small>Negociou</small><strong>${escapeHtml(item.quem_negociou || "—")}</strong></span>
              <span><small>Prazo</small><strong>${escapeHtml(item.para_quando_exibicao || item.para_quando || "—")}</strong></span>
            </div>
          </div>
        </td>
      </tr>` : "";
    return `<tr class="order-main-row ${priority ? "order-row-priority" : (nextByDeadline ? "order-row-next" : "")}" data-order-main-row="${escapeHtml(item.id)}">
      <td>${orderPriorityBadge(item, nearestRegularDeadline)}</td>
      <td>${escapeHtml(item.data)}</td>
      <td>${familyChipHtml(family, {nome:familyName, icone:familyIcon, responsavel:familyResponsible, linked})}</td>
      <td><div class="order-product-cell">${orderItemsHtml(item)}${observationButton}</div></td>
      <td>${orderDeadlineHtml(item)}</td>
      <td>${personHtml(item.quem_negociou)}</td>
      <td>${moneyTypeBadge(item.tipo_dinheiro, item.percentual_dinheiro_sujo)}</td>
      <td>${currency(item.valor)}</td>
      <td>${deliveryControl(item)}</td>
    </tr>${detailsRow}`;
  }).join(""));
}

function toggleOrderDetails(orderId, forceOpen = null){
  if(!encomendasTable) return;
  const detailsRow = Array.from(encomendasTable.querySelectorAll("[data-order-details-row]"))
    .find(row => row.dataset.orderDetailsRow === orderId);
  const mainRow = Array.from(encomendasTable.querySelectorAll("[data-order-main-row]"))
    .find(row => row.dataset.orderMainRow === orderId);
  if(!detailsRow) return;

  const willOpen = forceOpen === null ? detailsRow.hidden : Boolean(forceOpen);
  detailsRow.hidden = !willOpen;
  mainRow?.classList.toggle("details-open", willOpen);
  encomendasTable.querySelectorAll("[data-toggle-order-details]").forEach(button => {
    if(button.dataset.toggleOrderDetails !== orderId) return;
    button.setAttribute("aria-expanded", String(willOpen));
    button.classList.toggle("active", willOpen);
    const label = button.querySelector(".order-details-label");
    if(label) label.textContent = willOpen ? "Ocultar observação" : "Ver observação";
  });
}

function setActiveOrderFilter(filterName){
  encomendasFiltroAtivo = filterName || "all";
  encomendasQuickFilters.forEach(button => {
    const active = button.dataset.orderFilter === encomendasFiltroAtivo;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  renderEncomendas();
}

function clearOrderFilters(){
  if(encomendasBusca) encomendasBusca.value = "";
  if(encomendasOrdenacao) encomendasOrdenacao.value = "priority-deadline";
  if(encomendasDataInicio) encomendasDataInicio.value = "";
  if(encomendasDataFim) encomendasDataFim.value = "";
  setActiveOrderFilter("all");
}

encomendasAdvancedToggle?.addEventListener("click", () => {
  const willOpen = Boolean(encomendasAdvancedFilters?.hidden);
  if(encomendasAdvancedFilters) encomendasAdvancedFilters.hidden = !willOpen;
  encomendasAdvancedToggle.setAttribute("aria-expanded", String(willOpen));
  encomendasAdvancedToggle.classList.toggle("active", willOpen);
  encomendasAdvancedToggle.textContent = willOpen ? "Ocultar filtros" : "Filtros avançados";
});

function iniciarEdicaoEncomenda(id, {entregue = false} = {}){
  const source = entregue ? encomendasEntreguesCache : encomendasCache;
  const item = source.find(encomenda => encomenda.id === id);
  if(!item || !encomendaForm) return;
  setEncomendaEdicaoEntregue(entregue);

  const itens = Array.isArray(item.itens) ? item.itens : [];
  const family = familyForOrder(item);

  encomendaEmEdicaoId = id;
  if(encomendaFamiliaSelect) encomendaFamiliaSelect.value = family?.id || item.familia_id || "";
  renderFamilySelectionSummary(family, encomendaFamilySummary);

  // Itens que saíram do catálogo (ex.: produtos da season anterior) ganham um cartão próprio na edição.
  // Encomendas antigas, anteriores ao campo itens_json, viram um item a partir do texto do pedido.
  let pedido = itens;
  if(!pedido.length && String(item.o_que_pediu || "").trim()){
    const match = String(item.o_que_pediu).match(/^\s*(?:(\d+)\s*x?\s*)?(.+?)\s*$/i);
    const quantidade = Number(match?.[1] || 1);
    pedido = [{produto:(match?.[2] || item.o_que_pediu).trim(), quantidade, valor_unitario:quantidade > 0 ? Number((Number(item.valor_base || item.valor || 0) / quantidade).toFixed(2)) : 0}];
  }
  renderTempOrderItems(pedido.map(produto => produto.produto), {keepTyped:false});
  pedido.forEach(produto => {
    const card = tempOrderCards().find(item => normalizeFamilyFlyerKey(item.dataset.tempOrderItem) === normalizeFamilyFlyerKey(produto.produto));
    if(!card) return;
    card.querySelector("[data-temp-qty]").value = produto.quantidade || "";
    card.querySelector("[data-temp-val]").value = produto.valor_unitario ?? "";
    // Mostra o multiplicador que bate com o valor salvo, quando ele for exato (ex.: 1,5x).
    const base = Number(card.dataset.tempBase || 0);
    const multSelect = card.querySelector("[data-temp-mult]");
    const ratio = base > 0 ? Number(produto.valor_unitario || 0) / base : 0;
    if(multSelect && ratio >= 0.1 && ratio <= 4 && Math.abs(Math.round(ratio * 10) / 10 - ratio) < 0.001){
      multSelect.value = String(normalizeMultiplier(ratio));
    }
  });

  document.getElementById("e_para_quando").value = orderDeadlineInputValue(item);
  document.getElementById("e_quem_negociou").value = item.quem_negociou || "";
  document.getElementById("e_entregue").value = String(item.entregue || "Não").toLowerCase() === "sim" ? "Sim" : "Não";
  const dirtyMoney = String(item.tipo_dinheiro || "Dinheiro limpo").toLowerCase() === "dinheiro sujo";
  document.getElementById("e_tipo_dinheiro").value = dirtyMoney ? "Dinheiro sujo" : "Dinheiro limpo";
  document.getElementById("e_percentual_dinheiro_sujo").value = dirtyMoney
    ? dirtyMoneyPercentage(item.percentual_dinheiro_sujo ?? 30)
    : 30;
  document.getElementById("e_observacao").value = item.observacao || "";
  document.getElementById("e_prioridade").checked = Boolean(item.prioridade);
  updatePreviewEncomenda();

  if(encomendaSubmitBtn) encomendaSubmitBtn.textContent = "Salvar alterações";
  if(encomendaCancelEditBtn) encomendaCancelEditBtn.hidden = false;
  setText("encomendaFormKicker", entregue ? `Corrigir encomenda entregue${item.entregue_em ? ` em ${String(item.entregue_em).replace(/(\d{1,2}:\d{2}):\d{2}$/, "$1")}` : ""}` : "Editar encomenda");
  setText("encomendaFormTitle", family ? `${family.icone || "🤝"} ${family.nome}` : (item.familia_nome || item.quem_pediu || "Atualizar encomenda"));
  setFeedback(encomendaFeedback, entregue
    ? "Corrija o que estiver errado e clique em Salvar alterações. As vendas desta encomenda serão atualizadas."
    : "Edite os campos e clique em Salvar alterações.");
  setDisclosurePanelOpen("encomendaEntryPanel", true, true);
}

encomendaCancelEditBtn?.addEventListener("click", () => {
  resetEncomendaForm();
  setFeedback(encomendaFeedback, "Edição cancelada.");
});

async function sendPost(url, payload, feedbackEl, loadingMessage, successMessage){
  if(!canWrite){
    setFeedback(feedbackEl, "Seu usuário está em modo somente leitura.", true);
    return null;
  }

  try{
    setFeedback(feedbackEl, loadingMessage);
    const {res, data} = await fetchJson(url, {
      method:"POST",
      headers:csrfHeaders({"Content-Type":"application/json"}),
      body:JSON.stringify(payload)
    });
    if(!res.ok){
      setFeedback(feedbackEl, data.error || `Erro ${res.status} ao salvar registro.`, true);
      return null;
    }
    setFeedback(feedbackEl, data.message || successMessage);
    await loadAll();
    return data;
  }catch(error){
    setFeedback(feedbackEl, `Falha ao conectar com o servidor: ${error.message}`, true);
    return null;
  }
}

movForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const familiaId = inputValue("m_familia_id").trim();
  const selectedFamily = familiasCache.find(item => item.id === familiaId);
  const sameFamilyEdit = Boolean(movEdicao && familiaId && familiaId === movEdicao.familiaId);
  if(selectedFamily && !sameFamilyEdit && !familyMarketInfo(selectedFamily).open){
    setFeedback(movFeedback, `${selectedFamily.nome}: ${familyMarketInfo(selectedFamily).detail}.`, true);
    return;
  }
  const pendingTyped = inputValue("m_produto").trim();
  if(pendingTyped) addTypedMovItem();
  const itens = movItemCards().map(card => ({
    produto: card.dataset.movItem,
    quantidade: Number(card.querySelector("[data-mov-qty]")?.value || 0),
    valor_unitario: Number(card.querySelector("[data-mov-val]")?.value || 0),
  }));
  if(!itens.length){
    setFeedback(movFeedback, "Escolha pelo menos um produto.", true);
    return;
  }
  const semQuantidade = itens.find(item => !(item.quantidade > 0));
  if(semQuantidade){
    setFeedback(movFeedback, `Informe a quantidade de ${semQuantidade.produto}.`, true);
    findMovItemCard(semQuantidade.produto)?.querySelector("[data-mov-qty]")?.focus();
    return;
  }
  const avulso = inputValue("m_avulso").trim();
  const responsavel = inputValue("m_responsavel").trim();
  const common = {
    itens,
    familia_id: familiaId,
    tipo_dinheiro: inputValue("m_tipo_dinheiro"),
    percentual_dinheiro_sujo: dirtyMoneyPercentage(inputValue("m_percentual_dinheiro_sujo")),
    observacao: inputValue("m_observacao").trim(),
  };
  const isVenda = movTipo === "venda";
  const payload = isVenda
    ? {...common, quem_compra: avulso, quem_vende: responsavel}
    : {...common, quem_vendeu: avulso, quem_pediu: responsavel};
  if(movEdicao){
    if(itens.length !== 1){
      setFeedback(movFeedback, "Na edição, o registro tem um produto só.", true);
      return;
    }
    const {produto, quantidade, valor_unitario} = itens[0];
    const editPayload = {...payload, produto, quantidade, valor_unitario};
    delete editPayload.itens;
    try{
      setFeedback(movFeedback, "Salvando alteração...");
      const trocandoTipo = movTipo !== movEdicao.tipo;
      const editUrl = trocandoTipo
        ? `/api/movimentacoes/${movEdicao.tipo}/${encodeURIComponent(movEdicao.id)}/trocar-tipo`
        : `/api/${isVenda ? "vendas" : "compras"}/${encodeURIComponent(movEdicao.id)}`;
      const {res, data} = await fetchJson(editUrl, {
        method:trocandoTipo ? "POST" : "PUT",
        headers:csrfHeaders({"Content-Type":"application/json"}),
        body:JSON.stringify(editPayload)
      });
      setFeedback(movFeedback, data.message || data.error || (res.ok ? "Registro atualizado." : "Erro ao atualizar."), !res.ok);
      if(res.ok){
        resetMovForm();
        setFeedback(movFeedback, data.message || "Registro atualizado.");
        await loadAll();
        if(trocandoTipo && movFiltro !== "all" && movFiltro !== movTipo) setMovFiltro(movTipo);
      }
    }catch(error){
      setFeedback(movFeedback, `Falha ao atualizar: ${error.message}`, true);
    }
    return;
  }
  const ok = isVenda
    ? await sendPost("/api/vendas", payload, movFeedback, "Salvando venda...", "Venda salva.")
    : await sendPost("/api/compras", payload, movFeedback, "Salvando compra...", "Compra salva.");
  if(ok){
    resetMovForm();
    setFeedback(movFeedback, ok.message || (isVenda ? "Venda salva." : "Compra salva."));
  }
});

encomendaForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const familiaId = inputValue("e_familia_id").trim();
  if(!familiaId){
    setFeedback(encomendaFeedback, "Selecione a família ou gangue responsável pela encomenda.", true);
    return;
  }
  const selectedFamily = familiasCache.find(item => item.id === familiaId);
  if(!encomendaEdicaoEntregue && selectedFamily && !familyMarketInfo(selectedFamily).open){
    setFeedback(encomendaFeedback, `${selectedFamily.nome}: ${familyMarketInfo(selectedFamily).detail}.`, true);
    return;
  }
  if(!tempOrderCards().length){
    setFeedback(encomendaFeedback, "Nenhum produto cadastrado ainda. O kokusai precisa cadastrar os produtos na aba Produtos.", true);
    return;
  }
  const itens = tempOrderCards().filter(card => !card.hidden).map(card => ({
    produto:card.dataset.tempOrderItem,
    quantidade:Number(card.querySelector("[data-temp-qty]")?.value || 0),
    valor_unitario:Number(card.querySelector("[data-temp-val]")?.value || 0),
  }));
  if(!itens.length){
    setFeedback(encomendaFeedback, "Clique nos produtos do pedido para escolher o que vai ser vendido.", true);
    return;
  }

  if(!itens.some(item => Number.isInteger(item.quantidade) && item.quantidade > 0)){
    setFeedback(encomendaFeedback, "Informe a quantidade de pelo menos um produto do pedido.", true);
    return;
  }
  if(itens.some(item => item.quantidade < 0 || !Number.isInteger(item.quantidade))){
    setFeedback(encomendaFeedback, "As quantidades precisam ser números inteiros.", true);
    return;
  }
  if(itens.some(item => item.quantidade > 0 && (!Number.isFinite(item.valor_unitario) || item.valor_unitario < 0))){
    setFeedback(encomendaFeedback, "Informe um valor unitário válido para cada produto selecionado.", true);
    return;
  }

  const payload = {
    familia_id: familiaId,
    itens,
    para_quando: inputValue("e_para_quando").trim(),
    quem_negociou: inputValue("e_quem_negociou").trim(),
    entregue: inputValue("e_entregue"),
    tipo_dinheiro: inputValue("e_tipo_dinheiro"),
    percentual_dinheiro_sujo: dirtyMoneyPercentage(inputValue("e_percentual_dinheiro_sujo")),
    prioridade: Boolean(document.getElementById("e_prioridade")?.checked),
    observacao: inputValue("e_observacao").trim(),
  };

  if(encomendaEmEdicaoId){
    try{
      setFeedback(encomendaFeedback, "Salvando alterações...");
      const editUrl = encomendaEdicaoEntregue
        ? `/api/encomendas/entregues/${encodeURIComponent(encomendaEmEdicaoId)}`
        : `/api/encomendas/${encodeURIComponent(encomendaEmEdicaoId)}`;
      const {res, data} = await fetchJson(editUrl, {
        method:"PUT",
        headers:csrfHeaders({"Content-Type":"application/json"}),
        body:JSON.stringify(payload)
      });
      setFeedback(encomendaFeedback, data.message || (res.ok ? "Encomenda atualizada." : "Erro ao atualizar encomenda."), !res.ok);
      if(res.ok){
        resetEncomendaForm();
        await Promise.all([loadEncomendas(), loadMovimentacoes(), loadResumo(), loadRelatorio()]);
        if(data.moved_to_vendas) showVendasHistory();
      }
    }catch(error){
      setFeedback(encomendaFeedback, `Falha ao atualizar encomenda: ${error.message}`, true);
    }
    return;
  }

  const result = await sendPost("/api/encomendas", payload, encomendaFeedback, "Salvando encomenda...", "Encomenda salva com sucesso.");
  if(result){
    resetEncomendaForm();
    if(result.moved_to_vendas) showVendasHistory();
  }
});

/* Responsável pelo contato da reunião: sugere nomes já usados para não variar a grafia. */
function atualizarResponsaveisDatalist(){
  const datalist = document.getElementById("responsaveisDatalist");
  if(!datalist) return;
  const nomes = new Map();
  [...familiasCache, ...reunioesCache].forEach(item => {
    const nome = String(item?.responsavel_contato || "").trim();
    const key = personKey(nome);
    if(key && !nomes.has(key)) nomes.set(key, nome);
  });
  datalist.innerHTML = [...nomes.values()]
    .sort((a, b) => a.localeCompare(b, "pt-BR"))
    .map(nome => `<option value="${escapeHtml(nome)}"></option>`).join("");
}

/* Ao escolher uma família já cadastrada, puxa o responsável dela se o campo estiver vazio. */
document.getElementById("r_gangue")?.addEventListener("change", () => {
  const campo = document.getElementById("r_responsavel");
  if(!campo || campo.value.trim()) return;
  const key = personKey(inputValue("r_gangue"));
  const family = familiasCache.find(item => personKey(item.nome) === key);
  if(family?.responsavel_contato) campo.value = family.responsavel_contato;
});

function resetReuniaoForm(){
  reuniaoEmEdicaoId = null;
  reuniaoForm?.reset();
  if(reuniaoSubmitBtn) reuniaoSubmitBtn.textContent = "Agendar reunião";
  if(reuniaoCancelEditBtn) reuniaoCancelEditBtn.hidden = true;
  setText("reuniaoFormKicker", "Nova reunião");
  setText("reuniaoFormTitle", "Agendar compromisso");
}

function iniciarEdicaoReuniao(id){
  const item = reunioesCache.find(reuniao => reuniao.id === id);
  if(!item || !reuniaoForm) return;
  reuniaoEmEdicaoId = id;
  document.getElementById("r_titulo").value = item.titulo || "";
  document.getElementById("r_gangue").value = item.gangue || "";
  document.getElementById("r_icone").value = item.icone || "";
  document.getElementById("r_responsavel").value = item.responsavel_contato || "";
  document.getElementById("r_data").value = item.data || "";
  document.getElementById("r_horario").value = item.horario || "";
  document.getElementById("r_local").value = item.local || "";
  document.getElementById("r_pauta").value = item.pauta || "";
  if(reuniaoSubmitBtn) reuniaoSubmitBtn.textContent = "Salvar alterações";
  if(reuniaoCancelEditBtn) reuniaoCancelEditBtn.hidden = false;
  setText("reuniaoFormKicker", "Editar reunião");
  setText("reuniaoFormTitle", item.titulo || "Atualizar compromisso");
  setFeedback(reuniaoFeedback, "Edite os campos e clique em Salvar alterações.");
  setDisclosurePanelOpen("reuniaoEntryPanel", true, true);
}

reuniaoCancelEditBtn?.addEventListener("click", () => {
  resetReuniaoForm();
  setFeedback(reuniaoFeedback, "Edição cancelada.");
});

reuniaoForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    titulo: inputValue("r_titulo"), gangue: inputValue("r_gangue"), icone: inputValue("r_icone"),
    responsavel_contato: inputValue("r_responsavel").trim(),
    data: inputValue("r_data"), horario: inputValue("r_horario"), local: inputValue("r_local"), pauta: inputValue("r_pauta")
  };

  if(reuniaoEmEdicaoId){
    try{
      setFeedback(reuniaoFeedback, "Salvando alterações...");
      const {res, data} = await fetchJson(`/api/reunioes/${encodeURIComponent(reuniaoEmEdicaoId)}`, {
        method:"PUT",
        headers:csrfHeaders({"Content-Type":"application/json"}),
        body:JSON.stringify(payload)
      });
      setFeedback(reuniaoFeedback, data.message || (res.ok ? "Reunião atualizada." : "Erro ao atualizar reunião."), !res.ok);
      if(res.ok){ resetReuniaoForm(); await loadReunioes(); }
    }catch(error){ setFeedback(reuniaoFeedback, `Falha ao atualizar: ${error.message}`, true); }
    return;
  }

  const result = await sendPost("/api/reunioes", payload, reuniaoFeedback, "Agendando reunião...", "Reunião agendada com sucesso.");
  if(result){ resetReuniaoForm(); await loadReunioes(); }
});

reunioesGrid?.addEventListener("click", async (event) => {
  const editButton = event.target.closest("[data-editar-reuniao]");
  if(editButton){ iniciarEdicaoReuniao(editButton.dataset.editarReuniao); return; }

  const cancelButton = event.target.closest("[data-cancelar-reuniao]");
  if(cancelButton){
    if(!window.confirm("Marcar esta reunião como cancelada?")) return;
    cancelButton.disabled = true;
    try{
      const {res, data} = await fetchJson(`/api/reunioes/${encodeURIComponent(cancelButton.dataset.cancelarReuniao)}/cancelar`, {method:"POST", headers:csrfHeaders()});
      setFeedback(reuniaoFeedback, data.message || (res.ok ? "Reunião cancelada." : "Erro ao cancelar."), !res.ok);
      if(res.ok) await loadReunioes();
    }catch(error){ setFeedback(reuniaoFeedback, `Falha ao cancelar: ${error.message}`, true); }
    finally{ cancelButton.disabled = false; }
    return;
  }

  const button = event.target.closest("[data-finalizar-reuniao]");
  if(!button) return;
  if(!window.confirm("Marcar esta reunião como finalizada?")) return;
  button.disabled = true;
  try{
    const {res, data} = await fetchJson(`/api/reunioes/${encodeURIComponent(button.dataset.finalizarReuniao)}/finalizar`, {method:"POST", headers:csrfHeaders()});
    setFeedback(reuniaoFeedback, data.message || (res.ok ? "Reunião finalizada." : "Erro ao finalizar."), !res.ok);
    if(res.ok) await Promise.all([loadReunioes(), loadFamilias()]);
  }catch(error){ setFeedback(reuniaoFeedback, `Falha ao finalizar: ${error.message}`, true); }
  finally{ button.disabled = false; }
});

encomendasTable?.addEventListener("click", async (event) => {
  const detailsButton = event.target.closest("[data-toggle-order-details]");
  if(detailsButton){
    toggleOrderDetails(detailsButton.dataset.toggleOrderDetails);
    return;
  }

  const closeDetailsButton = event.target.closest("[data-close-order-details]");
  if(closeDetailsButton){
    toggleOrderDetails(closeDetailsButton.dataset.closeOrderDetails, false);
    return;
  }

  if(!canWrite) return;

  const editButton = event.target.closest("[data-editar-encomenda]");
  if(editButton){
    iniciarEdicaoEncomenda(editButton.dataset.editarEncomenda);
    return;
  }

  const cancelButton = event.target.closest("[data-cancelar-encomenda]");
  if(cancelButton){
    const id = cancelButton.dataset.cancelarEncomenda;
    if(!window.confirm("Cancelar esta encomenda? Ela será apagada imediatamente e não irá para Vendas.")) return;
    const row = cancelButton.closest("tr");
    const buttons = row ? row.querySelectorAll("button") : [cancelButton];
    buttons.forEach(btn => btn.disabled = true);
    setFeedback(encomendaFeedback, "Cancelando e apagando encomenda...");
    try{
      const {res, data} = await fetchJson(`/api/encomendas/${encodeURIComponent(id)}`, {
        method:"DELETE",
        headers:csrfHeaders()
      });
      setFeedback(encomendaFeedback, data.message || (res.ok ? "Encomenda cancelada." : "Erro ao cancelar encomenda."), !res.ok);
      if(res.ok) await Promise.all([loadEncomendas(), loadResumo(), loadRelatorio()]);
    }catch(error){
      setFeedback(encomendaFeedback, `Falha ao cancelar encomenda: ${error.message}`, true);
    }finally{
      buttons.forEach(btn => btn.disabled = false);
    }
    return;
  }

  const button = event.target.closest("[data-encomenda-entrega]");
  if(!button) return;

  const id = button.dataset.encomendaEntrega;
  const entregue = button.dataset.encomendaChoice;
  if(entregue === "Sim" && !window.confirm("Confirmar a entrega? A encomenda será removida daqui e registrada em Vendas.")) return;
  const row = button.closest("tr");
  const buttons = row ? row.querySelectorAll("button") : [button];
  buttons.forEach(btn => btn.disabled = true);
  setFeedback(encomendaFeedback, `Atualizando entrega para ${entregue.toUpperCase()}...`);

  try{
    const {res, data} = await fetchJson(`/api/encomendas/${encodeURIComponent(id)}/entrega`, {
      method:"POST",
      headers:csrfHeaders({"Content-Type":"application/json"}),
      body:JSON.stringify({entregue})
    });

    if(!res.ok){
      setFeedback(encomendaFeedback, data.error || "Erro ao atualizar entrega.", true);
      await loadEncomendas();
      return;
    }

    setFeedback(encomendaFeedback, data.message || "Status de entrega atualizado.");
    await Promise.all([loadEncomendas(), loadMovimentacoes(), loadResumo(), loadRelatorio()]);
    if(data.moved_to_vendas) showVendasHistory();
  }catch(error){
    setFeedback(encomendaFeedback, `Falha ao atualizar entrega: ${error.message}`, true);
  }finally{
    buttons.forEach(btn => btn.disabled = false);
  }
});

function resetFamiliaForm(){
  familiaEmEdicaoId = null;
  familiaForm?.reset();
  const mercado = document.getElementById("f_mercado");
  if(mercado) mercado.value = "Aberto";
  const contato = document.getElementById("f_contato");
  if(contato) contato.type = "password";
  const contato2 = document.getElementById("f_contato_2");
  if(contato2) contato2.type = "password";
  if(toggleFamilyContactBtn) toggleFamilyContactBtn.textContent = "Mostrar";
  if(toggleFamilyContact2Btn) toggleFamilyContact2Btn.textContent = "Mostrar";
  if(familiaSubmitBtn) familiaSubmitBtn.textContent = "Adicionar Família/Gangue";
  if(familiaCancelEditBtn) familiaCancelEditBtn.hidden = true;
  const entryPanel = document.getElementById("familiaEntryPanel");
  if(entryPanel) entryPanel.dataset.disclosureLabel = "Adicionar família";
  setText("familiaFormKicker", "Novo cadastro");
  setText("familiaFormTitle", "Adicionar Família/Gangue");
}

function storedFamilyFlyer(item, slot){
  const field = slot === 1 ? "flyer_url" : "flyer_url_2";
  return String(item?.[`${field}_stored`] || item?.[field] || "").trim();
}

function isStoredBucketFlyer(value){
  return String(value || "").startsWith("kokusai-bucket://");
}

function iniciarEdicaoFamilia(id){
  const item = familiasCache.find(familia => familia.id === id);
  if(!item || !familiaForm) return;
  familiaEmEdicaoId = id;
  document.getElementById("f_nome").value = item.nome || "";
  document.getElementById("f_icone").value = item.icone || "";
  document.getElementById("f_responsavel_contato").value = item.responsavel_contato || "";
  document.getElementById("f_mercado").value = item.mercado || "Aberto";
  document.getElementById("f_preco_venda").value = item.preco_venda_para_familia || "";
  document.getElementById("f_preco_compra").value = item.preco_compra_da_familia || "";
  document.getElementById("f_contato").value = item.contato || "";
  document.getElementById("f_contato_2").value = item.contato_2 || "";
  document.getElementById("f_flyer_oculto").checked = Boolean(item.flyer_oculto);
  document.getElementById("f_observacao").value = item.observacao || "";
  if(familiaSubmitBtn) familiaSubmitBtn.textContent = "Salvar alterações";
  if(familiaCancelEditBtn) familiaCancelEditBtn.hidden = false;
  const entryPanel = document.getElementById("familiaEntryPanel");
  if(entryPanel) entryPanel.dataset.disclosureLabel = "Editar informações";
  setText("familiaFormKicker", "Editar cadastro");
  setText("familiaFormTitle", item.nome || "Atualizar família/gangue");
  setFeedback(familiaFeedback, "Edite os dados e clique em Salvar alterações.");
  setDisclosurePanelOpen("familiaEntryPanel", true, true);
}

familiaCancelEditBtn?.addEventListener("click", () => {
  resetFamiliaForm();
  setFeedback(familiaFeedback, "Edição cancelada.");
});

function toggleSecretFamilyInput(inputId, button){
  const input = document.getElementById(inputId);
  if(!input) return;
  const showing = input.type === "text";
  input.type = showing ? "password" : "text";
  if(button) button.textContent = showing ? "Mostrar" : "Esconder";
}

toggleFamilyContactBtn?.addEventListener("click", () => toggleSecretFamilyInput("f_contato", toggleFamilyContactBtn));
toggleFamilyContact2Btn?.addEventListener("click", () => toggleSecretFamilyInput("f_contato_2", toggleFamilyContact2Btn));



async function uploadFamilyFlyerFile(familyId, slot, file){
  if(!file) return null;
  const body = new FormData();
  body.append("slot", String(slot));
  body.append("flyer", file);
  const response = await fetch(`/api/familias/${encodeURIComponent(familyId)}/flyers`, {
    method:"POST",
    headers:csrfHeaders(),
    body,
  });
  const data = await parseResponse(response);
  if(!response.ok) throw new Error(data.error || `Não foi possível armazenar o Flyer ${slot}.`);
  return data;
}

familiaForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const editing = Boolean(familiaEmEdicaoId);
  const currentFamily = editing ? familiasCache.find(item => item.id === familiaEmEdicaoId) : null;
  const flyerFile1 = document.getElementById("f_flyer_file")?.files?.[0] || null;
  const flyerFile2 = document.getElementById("f_flyer_file_2")?.files?.[0] || null;
  const payload = {
    nome: inputValue("f_nome").trim(),
    icone: inputValue("f_icone").trim(),
    responsavel_contato: inputValue("f_responsavel_contato").trim(),
    mercado: inputValue("f_mercado"),
    preco_venda_para_familia: inputValue("f_preco_venda").trim(),
    preco_compra_da_familia: inputValue("f_preco_compra").trim(),
    contato: inputValue("f_contato").trim(),
    contato_2: inputValue("f_contato_2").trim(),
    flyer_url: editing ? storedFamilyFlyer(currentFamily, 1) : "",
    flyer_url_2: editing ? storedFamilyFlyer(currentFamily, 2) : "",
    flyer_oculto: Boolean(document.getElementById("f_flyer_oculto")?.checked),
    observacao: inputValue("f_observacao").trim(),
  };

  const url = editing ? `/api/familias/${encodeURIComponent(familiaEmEdicaoId)}` : "/api/familias";
  try{
    if(familiaSubmitBtn){
      familiaSubmitBtn.disabled = true;
      familiaSubmitBtn.textContent = editing ? "Salvando alterações..." : "Adicionando...";
    }
    setFeedback(familiaFeedback, editing ? "Salvando alterações..." : "Adicionando família/gangue...");
    const {res, data} = await fetchJson(url, {
      method:editing ? "PUT" : "POST",
      headers:csrfHeaders({"Content-Type":"application/json"}),
      body:JSON.stringify(payload)
    });
    setFeedback(familiaFeedback, data.message || (res.ok ? "Cadastro salvo." : "Erro ao salvar cadastro."), !res.ok);
    if(res.ok){
      const familyId = data.id || familiaEmEdicaoId;
      try{
        if(flyerFile1){
          setFeedback(familiaFeedback, "Cadastro salvo. Armazenando Flyer 1 no Bucket...");
          await uploadFamilyFlyerFile(familyId, 1, flyerFile1);
        }
        if(flyerFile2){
          setFeedback(familiaFeedback, `${flyerFile1 ? "Flyer 1 pronto. " : ""}Armazenando Flyer 2 no Bucket...`);
          await uploadFamilyFlyerFile(familyId, 2, flyerFile2);
        }
        setFeedback(familiaFeedback, flyerFile1 || flyerFile2 ? "Cadastro e flyers armazenados permanentemente." : (data.message || "Cadastro salvo."));
        resetFamiliaForm();
      }catch(uploadError){
        setFeedback(familiaFeedback, `O cadastro foi salvo, mas houve falha no upload: ${uploadError.message}`, true);
      }
      await loadFamilias();
    }
  }catch(error){
    setFeedback(familiaFeedback, `Falha ao salvar família/gangue: ${error.message}`, true);
  }finally{
    if(familiaSubmitBtn){
      familiaSubmitBtn.disabled = false;
      familiaSubmitBtn.textContent = familiaEmEdicaoId ? "Salvar alterações" : "Adicionar Família/Gangue";
    }
  }
});

function familyPayloadFromItem(item, overrides = {}){
  return {
    nome:item?.nome || "",
    icone:item?.icone || "",
    responsavel_contato:item?.responsavel_contato || "",
    mercado:item?.mercado || "Aberto",
    preco_venda_para_familia:item?.preco_venda_para_familia || "",
    preco_compra_da_familia:item?.preco_compra_da_familia || "",
    contato:item?.contato || "",
    contato_2:item?.contato_2 || "",
    flyer_url:storedFamilyFlyer(item, 1),
    flyer_url_2:storedFamilyFlyer(item, 2),
    flyer_oculto:Boolean(item?.flyer_oculto),
    observacao:item?.observacao || "",
    ...overrides,
  };
}

function closeFamilyDeleteConfirm(){
  if(!familyDeleteConfirm) return;
  familyDeleteConfirm.hidden = true;
  pendingFamilyDelete = null;
  if(familyDeleteConfirmInput){
    familyDeleteConfirmInput.value = "";
    familyDeleteConfirmInput.disabled = false;
  }
  if(familyDeleteConfirmSubmit){
    familyDeleteConfirmSubmit.disabled = true;
    familyDeleteConfirmSubmit.textContent = "Excluir definitivamente";
  }
  if(familyDeletePreviousFocus?.isConnected) familyDeletePreviousFocus.focus();
  familyDeletePreviousFocus = null;
}

function syncFamilyDeleteConfirmation(){
  if(!familyDeleteConfirmInput || !familyDeleteConfirmSubmit || !pendingFamilyDelete) return;
  familyDeleteConfirmSubmit.disabled = normalizeFamilyFlyerKey(familyDeleteConfirmInput.value) !== normalizeFamilyFlyerKey(pendingFamilyDelete.nome);
}

function openFamilyDeleteConfirm(item){
  if(!item || !familyDeleteConfirm){
    setFeedback(familiaFeedback, "Não foi possível abrir a confirmação de exclusão.", true);
    return;
  }
  pendingFamilyDelete = {id:item.id, nome:item.nome || "Família"};
  familyDeletePreviousFocus = document.activeElement;
  if(familyDeleteConfirmTitle) familyDeleteConfirmTitle.textContent = `Excluir ${pendingFamilyDelete.nome}?`;
  if(familyDeleteConfirmText) familyDeleteConfirmText.textContent = `${pendingFamilyDelete.nome} deixará de aparecer no cadastro e não poderá receber novas movimentações.`;
  if(familyDeleteConfirmName) familyDeleteConfirmName.textContent = pendingFamilyDelete.nome;
  if(familyDeleteConfirmInput){
    familyDeleteConfirmInput.value = "";
    familyDeleteConfirmInput.disabled = false;
  }
  if(familyDeleteConfirmSubmit){
    familyDeleteConfirmSubmit.disabled = true;
    familyDeleteConfirmSubmit.textContent = "Excluir definitivamente";
  }
  familyDeleteConfirm.hidden = false;
  requestAnimationFrame(() => familyDeleteConfirmInput?.focus());
}

async function submitFamilyDelete(){
  if(!pendingFamilyDelete || !familyDeleteConfirmSubmit || familyDeleteConfirmSubmit.disabled || !canWrite) return;
  const item = {...pendingFamilyDelete};
  familyDeleteConfirmSubmit.disabled = true;
  familyDeleteConfirmSubmit.textContent = "Excluindo...";
  if(familyDeleteConfirmInput) familyDeleteConfirmInput.disabled = true;
  try{
    const {res, data} = await fetchJson(`/api/familias/${encodeURIComponent(item.id)}`, {
      method:"DELETE",
      headers:csrfHeaders(),
    });
    setFeedback(familiaFeedback, data.message || (res.ok ? "Família excluída." : "Erro ao excluir família."), !res.ok);
    if(res.ok){
      closeFamilyDeleteConfirm();
      await loadFamilias();
      return;
    }
  }catch(error){
    setFeedback(familiaFeedback, `Falha ao excluir família: ${error.message}`, true);
  }
  if(familyDeleteConfirmInput) familyDeleteConfirmInput.disabled = false;
  familyDeleteConfirmSubmit.textContent = "Excluir definitivamente";
  syncFamilyDeleteConfirmation();
}

familiasGrid?.addEventListener("click", async (event) => {
  const contactButton = event.target.closest("[data-toggle-family-contact]");
  if(contactButton){
    const contact = contactButton.closest(".family-contact");
    const value = contact?.querySelector("[data-family-contact-value]");
    if(!value) return;
    const willShow = value.hidden;
    value.hidden = !willShow;
    contactButton.textContent = willShow ? "Esconder contato" : "Mostrar contato";
    return;
  }

  const editButton = event.target.closest("[data-editar-familia]");
  if(editButton){
    iniciarEdicaoFamilia(editButton.dataset.editarFamilia);
    return;
  }

  const flyerButton = event.target.closest("[data-remover-flyer]");
  if(flyerButton && canWrite){
    const id = flyerButton.dataset.removerFlyer;
    const item = familiasCache.find(familia => familia.id === id);
    if(!item || !window.confirm(`Remover os flyers de ${item.nome}? Você poderá adicionar outras imagens depois em Editar.`)) return;
    flyerButton.disabled = true;
    try{
      const {res, data} = await fetchJson(`/api/familias/${encodeURIComponent(id)}`, {
        method:"PUT",
        headers:csrfHeaders({"Content-Type":"application/json"}),
        body:JSON.stringify(familyPayloadFromItem(item, {flyer_url:"", flyer_url_2:"", flyer_oculto:true})),
      });
      setFeedback(familiaFeedback, data.message || (res.ok ? "Flyers removidos." : "Erro ao remover flyers."), !res.ok);
      if(res.ok) await loadFamilias();
    }catch(error){
      setFeedback(familiaFeedback, `Falha ao remover flyers: ${error.message}`, true);
    }finally{
      flyerButton.disabled = false;
    }
    return;
  }

  const deleteButton = event.target.closest("[data-apagar-familia]");
  if(!deleteButton || !canWrite) return;
  const id = deleteButton.dataset.apagarFamilia;
  const item = familiasCache.find(familia => familia.id === id);
  openFamilyDeleteConfirm(item);
});

function integer(value){
  return new Intl.NumberFormat("pt-BR", {maximumFractionDigits:0}).format(Number(value || 0));
}

function formatQty(value){
  return new Intl.NumberFormat("pt-BR", {maximumFractionDigits:2}).format(Number(value || 0));
}

function craftKey(value){
  return normalizeFamilyFlyerKey(value);
}

function recipeUnitCost(recipe){
  const total = (recipe.materiais || []).reduce((sum, item) => sum + Number(item.quantidade || 0) * Number(item.custo_unitario || 0), 0);
  return {porCraft:total, porUnidade:total / Math.max(1, Number(recipe.rende || 1))};
}

function renderCraftInputs(){
  if(!craftInputsBox) return;
  if(!craftRecipes.length){
    craftInputsBox.innerHTML = '<div class="family-empty">Nenhum craft cadastrado ainda. Use "Adicionar craft" acima.</div>';
    return;
  }
  // Escolhe o craft numa lista suspensa; só os escolhidos aparecem embaixo, com a quantidade.
  const options = craftRecipes.map(recipe => `<option value="${escapeHtml(recipe.id)}">${escapeHtml(recipe.nome)}</option>`).join("");
  const picked = craftRecipes.filter(recipe => Number(craftQuantities[recipe.id] || 0) > 0);
  const rows = picked.map(recipe => {
    const rende = Number(recipe.rende || 1);
    return `<div class="craft-picked-row">
      <label for="craft_qty_${escapeHtml(recipe.id)}">${escapeHtml(recipe.nome)}${rende > 1 ? `<small>cada craft rende ${integer(rende)}</small>` : ""}</label>
      <input id="craft_qty_${escapeHtml(recipe.id)}" type="number" min="0" step="1" value="${escapeHtml(craftQuantities[recipe.id])}" data-craft-recipe="${escapeHtml(recipe.id)}" aria-label="Quantidade de ${escapeHtml(recipe.nome)}" />
      <button type="button" class="family-quick-delete" data-craft-remove="${escapeHtml(recipe.id)}" aria-label="Tirar ${escapeHtml(recipe.nome)} do cálculo">✕</button>
    </div>`;
  }).join("");
  craftInputsBox.innerHTML = `
    ${craftOrderPickerHtml()}
    <div class="craft-pick">
      <div class="field">
        <label for="craftPickSelect">O que vai craftar</label>
        <select id="craftPickSelect"><option value="">Escolha o craft</option>${options}</select>
      </div>
      <div class="field">
        <label for="craftPickQty">Quantidade</label>
        <input id="craftPickQty" type="number" min="1" step="1" value="1" />
      </div>
      <button type="button" class="ghost-btn" id="craftPickAdd">Adicionar</button>
    </div>
    <div class="craft-picked">${rows || '<p class="field-help">Nenhum craft no cálculo ainda.</p>'}</div>`;
}

// Encomenda pendente escolhida na calculadora ("" = nenhuma, "__todas__" = todas as pendentes).
let craftOrderSelecionada = "";
let craftOrderAviso = "";

function orderItemsForCraft(item){
  const itens = Array.isArray(item?.itens) ? item.itens.filter(produto => String(produto?.produto || "").trim()) : [];
  if(itens.length) return itens.map(produto => ({produto:String(produto.produto).trim(), quantidade:Math.max(0, Math.floor(Number(produto.quantidade || 0)) || 0)}));
  // Encomendas antigas, sem itens_json: tenta ler "3x Produto" do texto do pedido.
  const texto = String(item?.o_que_pediu || "").trim();
  if(!texto) return [];
  const match = texto.match(/^\s*(?:(\d+)\s*x?\s*)?(.+?)\s*$/i);
  return [{produto:(match?.[2] || texto).trim(), quantidade:Number(match?.[1] || 1)}];
}

function craftOrderLabel(item){
  const family = familyForOrder(item);
  const nome = family?.nome || item.familia_nome || item.quem_pediu || "Família não vinculada";
  const itens = orderItemsForCraft(item).map(produto => `${integer(produto.quantidade)}x ${produto.produto}`).join(", ");
  const timestamp = orderDeadlineTimestamp(item);
  const prazo = Number.isFinite(timestamp)
    ? new Date(timestamp).toLocaleString("pt-BR", {day:"2-digit", month:"2-digit", hour:"2-digit", minute:"2-digit"})
    : String(item.para_quando_exibicao || item.para_quando || "").trim();
  return `${item.prioridade ? "★ " : ""}${nome}${itens ? ` · ${itens}` : ""}${prazo ? ` · prazo ${prazo}` : ""}`;
}

function sortedPendingOrders(){
  return [...encomendasCache].sort((a, b) => {
    if(Boolean(a.prioridade) !== Boolean(b.prioridade)) return a.prioridade ? -1 : 1;
    const da = orderDeadlineTimestamp(a), db = orderDeadlineTimestamp(b);
    return (Number.isFinite(da) ? da : Infinity) - (Number.isFinite(db) ? db : Infinity);
  });
}

function craftOrderPickerHtml(){
  const pedidos = sortedPendingOrders();
  if(!pedidos.length){
    return `<div class="craft-order-pick"><p class="field-help">Nenhuma encomenda pendente para calcular.</p></div>`;
  }
  if(craftOrderSelecionada && craftOrderSelecionada !== "__todas__" && !pedidos.some(item => item.id === craftOrderSelecionada)) craftOrderSelecionada = "";
  const options = pedidos.map(item => `<option value="${escapeHtml(item.id)}"${item.id === craftOrderSelecionada ? " selected" : ""}>${escapeHtml(craftOrderLabel(item))}</option>`).join("");
  return `<div class="craft-order-pick">
      <div class="field">
        <label for="craftOrderSelect">Calcular encomenda pendente</label>
        <select id="craftOrderSelect">
          <option value="">Escolha a encomenda</option>
          ${pedidos.length > 1 ? `<option value="__todas__"${craftOrderSelecionada === "__todas__" ? " selected" : ""}>Todas as encomendas pendentes (${integer(pedidos.length)})</option>` : ""}
          ${options}
        </select>
      </div>
      ${craftOrderAviso ? `<p class="field-help craft-order-note">${escapeHtml(craftOrderAviso)}</p>` : ""}
    </div>`;
}

function applyOrderToCraft(orderId){
  craftOrderSelecionada = orderId || "";
  craftOrderAviso = "";
  if(!craftOrderSelecionada){
    renderCraftInputs();
    return;
  }
  const pedidos = craftOrderSelecionada === "__todas__"
    ? encomendasCache
    : encomendasCache.filter(item => item.id === craftOrderSelecionada);
  const recipesByKey = new Map(craftRecipes.map(recipe => [craftKey(recipe.nome), recipe]));
  const semCraft = new Set();
  // Troca o cálculo atual pelos itens da encomenda (o que você já tem continua preenchido).
  Object.keys(craftQuantities).forEach(key => delete craftQuantities[key]);
  pedidos.forEach(pedido => {
    orderItemsForCraft(pedido).forEach(produto => {
      const recipe = recipesByKey.get(craftKey(produto.produto));
      if(!recipe){ semCraft.add(produto.produto); return; }
      if(produto.quantidade > 0) craftQuantities[recipe.id] = (Number(craftQuantities[recipe.id] || 0) || 0) + produto.quantidade;
    });
  });
  if(semCraft.size) craftOrderAviso = `Sem craft cadastrado, fora do cálculo: ${Array.from(semCraft).join(", ")}.`;
  renderCraftInputs();
  renderCraft();
}

function addPickedCraft(){
  const select = document.getElementById("craftPickSelect");
  const qty = Math.max(0, Math.floor(Number(document.getElementById("craftPickQty")?.value || 0)) || 0);
  if(!select?.value || qty <= 0) return;
  craftQuantities[select.value] = (Number(craftQuantities[select.value] || 0) || 0) + qty;
  renderCraftInputs();
  renderCraft();
}

function collectCraftTotals(){
  const totals = new Map();
  let totalItens = 0;
  craftRecipes.forEach(recipe => {
    const quantity = Math.max(0, Math.floor(Number(craftQuantities[recipe.id] || 0)) || 0);
    if(quantity <= 0) return;
    totalItens += quantity;
    const crafts = Math.ceil(quantity / Math.max(1, Number(recipe.rende || 1)));
    (recipe.materiais || []).forEach(item => {
      const key = craftKey(item.nome);
      const amount = Number(item.quantidade || 0) * crafts;
      const entry = totals.get(key) || {nome:item.nome, total:0, custo:0};
      entry.total += amount;
      entry.custo += amount * Number(item.custo_unitario || 0);
      totals.set(key, entry);
    });
  });
  return {totalItens, totals};
}

function renderCraft(){
  if(!craftTable) return;

  if(!canWrite){
    setTableContent(craftTable, `<tr><td colspan="5">Modo somente leitura. Os crafts cadastrados estão abaixo.</td></tr>`);
    return;
  }

  const {totalItens, totals} = collectCraftTotals();
  if(totalItens <= 0 || totals.size === 0){
    setText("craftCustoTotal", currency(0));
    setText("craftCustoFalta", currency(0));
    setTableContent(craftTable, `<tr><td colspan="5">Informe uma quantidade para calcular.</td></tr>`);
    setFeedback(craftFeedback, craftRecipes.length ? "Informe uma quantidade para calcular os materiais." : "Cadastre um craft para usar a calculadora.");
    return;
  }

  let custoTotal = 0;
  let custoFalta = 0;
  const recipesByKey = new Map(craftRecipes.map(recipe => [craftKey(recipe.nome), recipe]));
  setTableContent(craftTable, Array.from(totals.entries()).map(([key, entry]) => {
    const tenho = Math.max(0, Number(craftInventory[key] || 0) || 0);
    const falta = Math.max(entry.total - tenho, 0);
    const custoUnit = entry.total > 0 ? entry.custo / entry.total : 0;
    custoTotal += entry.custo;
    custoFalta += falta * custoUnit;
    const subRecipe = recipesByKey.get(key);
    const craftButton = subRecipe && falta > 0
      ? `<button type="button" class="ghost-btn compact-btn craft-sub-btn" data-craft-falta="${escapeHtml(subRecipe.id)}" data-craft-falta-qtd="${Math.ceil(falta)}">Craftar ${formatQty(Math.ceil(falta))}</button>`
      : "";
    return `
      <tr>
        <td><strong>${escapeHtml(entry.nome)}</strong>${craftButton}</td>
        <td>${formatQty(entry.total)}</td>
        <td>
          <input class="mini-input" type="number" min="0" step="1" value="${tenho || ""}" placeholder="0" data-have-material="${escapeHtml(key)}" />
        </td>
        <td><span class="missing-value ${falta > 0 ? "pending" : "success"}">${formatQty(falta)}</span></td>
        <td>${entry.custo > 0 ? currency(entry.custo) : "—"}</td>
      </tr>`;
  }).join(""));

  setText("craftCustoTotal", currency(custoTotal));
  setText("craftCustoFalta", currency(custoFalta));
  setFeedback(craftFeedback, `Cálculo pronto: ${integer(totalItens)} unidade(s) no cálculo.`);
}

function renderRecipes(){
  if(!recipeGrid) return;
  if(!craftRecipes.length){
    recipeGrid.innerHTML = '<div class="family-empty">Nenhum craft cadastrado nesta season.</div>';
    return;
  }
  recipeGrid.innerHTML = craftRecipes.map(recipe => {
    const cost = recipeUnitCost(recipe);
    const rende = Number(recipe.rende || 1);
    const helper = [
      rende > 1 ? `Rende ${integer(rende)} por craft` : "Rende 1 por craft",
      cost.porCraft > 0 ? `custo ${currency(cost.porUnidade)} por unidade` : "",
    ].filter(Boolean).join(" · ");
    return `
    <details class="recipe-card">
      <summary class="recipe-head">
        <h4>${escapeHtml(recipe.nome)}</h4>
        <span>${escapeHtml(helper)}</span>
        <b aria-hidden="true">+</b>
      </summary>
      <div class="recipe-list">
        ${recipe.descricao ? `<p class="family-note">${escapeHtml(recipe.descricao)}</p>` : ""}
        ${(recipe.materiais || []).map(item => `
          <div>
            <span>${escapeHtml(item.nome)}${Number(item.custo_unitario || 0) > 0 ? ` <small>(${currency(item.custo_unitario)} cada)</small>` : ""}</span>
            <strong>${formatQty(item.quantidade)}</strong>
          </div>`).join("")}
        ${cost.porCraft > 0 ? `<div><span>Custo de um craft</span><strong>${currency(cost.porCraft)}</strong></div>` : ""}
        ${canWrite ? `<div class="family-card-controls recipe-actions">
          <button type="button" class="family-quick-edit" data-editar-receita="${escapeHtml(recipe.id)}">Editar</button>
          <button type="button" class="family-quick-delete" data-apagar-receita="${escapeHtml(recipe.id)}">Remover</button>
        </div>` : ""}
      </div>
    </details>`;
  }).join("");
}

async function loadReceitas(){
  try{
    const {res, data} = await fetchJson("/api/craft/receitas");
    if(!res.ok){
      if(recipeGrid) recipeGrid.innerHTML = `<div class="family-empty">${escapeHtml(data.error || "Erro ao carregar crafts.")}</div>`;
      return;
    }
    craftRecipes = Array.isArray(data.items) ? data.items : [];
    const ids = new Set(craftRecipes.map(recipe => recipe.id));
    Object.keys(craftQuantities).forEach(id => { if(!ids.has(id)) delete craftQuantities[id]; });
    const names = new Map();
    craftRecipes.forEach(recipe => {
      names.set(craftKey(recipe.nome), recipe.nome);
      (recipe.materiais || []).forEach(item => names.set(craftKey(item.nome), item.nome));
    });
    craftMaterialNames = Array.from(names.values()).sort((a, b) => a.localeCompare(b, "pt-BR", {sensitivity:"base"}));
    refreshReceitaMaterialSelects();
    renderCraftInputs();
    renderCraft();
    renderRecipes();
  }catch(error){
    if(recipeGrid) recipeGrid.innerHTML = `<div class="family-empty">Falha ao carregar crafts: ${escapeHtml(error.message)}</div>`;
  }
}

craftInputsBox?.addEventListener("click", event => {
  if(event.target.closest("#craftPickAdd")){ addPickedCraft(); return; }
  const remove = event.target.closest("[data-craft-remove]");
  if(!remove) return;
  delete craftQuantities[remove.dataset.craftRemove];
  renderCraftInputs();
  renderCraft();
});

craftInputsBox?.addEventListener("keydown", event => {
  if(event.key !== "Enter" || !event.target.closest("#craftPickQty, #craftPickSelect")) return;
  event.preventDefault();
  addPickedCraft();
});

craftInputsBox?.addEventListener("change", event => {
  if(event.target.id === "craftOrderSelect") applyOrderToCraft(event.target.value);
});

craftInputsBox?.addEventListener("input", event => {
  const input = event.target.closest("[data-craft-recipe]");
  if(!input) return;
  craftQuantities[input.dataset.craftRecipe] = Math.max(0, Math.floor(Number(input.value || 0)) || 0);
  renderCraft();
});

craftTable?.addEventListener("change", event => {
  const input = event.target.closest("[data-have-material]");
  if(!input) return;
  craftInventory[input.dataset.haveMaterial] = Math.max(0, Number(input.value || 0) || 0);
  renderCraft();
});

craftTable?.addEventListener("click", event => {
  const button = event.target.closest("[data-craft-falta]");
  if(!button) return;
  const id = button.dataset.craftFalta;
  craftQuantities[id] = (Number(craftQuantities[id] || 0) || 0) + (Number(button.dataset.craftFaltaQtd || 0) || 0);
  renderCraftInputs();
  renderCraft();
});

craftForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  renderCraft();
});

clearCraftBtn?.addEventListener("click", () => {
  craftOrderSelecionada = "";
  craftOrderAviso = "";
  Object.keys(craftQuantities).forEach(key => delete craftQuantities[key]);
  Object.keys(craftInventory).forEach(key => delete craftInventory[key]);
  renderCraftInputs();
  renderCraft();
});

/* ===== Cadastro de crafts (somente kokusai) ===== */
const receitaForm = document.getElementById("receitaForm");
const receitaMateriais = document.getElementById("receitaMateriais");
const receitaFeedback = document.getElementById("receitaFeedback");
const receitaSubmitBtn = document.getElementById("receitaSubmitBtn");
const receitaCancelEditBtn = document.getElementById("receitaCancelEditBtn");
let receitaEmEdicaoId = null;

// Materiais e crafts já cadastrados: a lista suspensa evita o mesmo material escrito de jeitos diferentes.
let craftMaterialNames = [];
const NOVO_MATERIAL = "__novo__";

function fillMaterialSelect(select, current){
  const known = craftMaterialNames.some(name => craftKey(name) === craftKey(current));
  const options = craftMaterialNames.map(name => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`);
  if(current && !known) options.push(`<option value="${escapeHtml(current)}">${escapeHtml(current)}</option>`);
  select.innerHTML = `<option value="">Escolha o material</option>${options.join("")}<option value="${NOVO_MATERIAL}">+ Novo material...</option>`;
  const match = craftMaterialNames.find(name => craftKey(name) === craftKey(current));
  select.value = match || current || "";
}

function refreshReceitaMaterialSelects(){
  receitaMateriais?.querySelectorAll("[data-material-select]").forEach(select => {
    if(select.value === NOVO_MATERIAL) return;
    fillMaterialSelect(select, select.value);
  });
}

function addReceitaMaterialRow(item = {}){
  if(!receitaMateriais) return;
  const row = document.createElement("div");
  row.className = "craft-material-row";
  row.innerHTML = `
    <div class="craft-material-pick">
      <select data-material-select aria-label="Material"></select>
      <input data-material-nome maxlength="80" placeholder="Nome do novo material" aria-label="Nome do novo material" hidden />
    </div>
    <input data-material-qtd type="number" min="0" step="any" placeholder="Qtd." aria-label="Quantidade por craft" />
    <input data-material-custo type="number" min="0" step="0.01" placeholder="Custo un. (opcional)" aria-label="Custo por unidade do material" />
    <button type="button" class="family-quick-delete" data-remover-material aria-label="Remover material">✕</button>`;
  fillMaterialSelect(row.querySelector("[data-material-select]"), item.nome || "");
  row.querySelector("[data-material-qtd]").value = item.quantidade ?? "";
  row.querySelector("[data-material-custo]").value = Number(item.custo_unitario || 0) > 0 ? item.custo_unitario : "";
  receitaMateriais.appendChild(row);
}

function receitaMaterialName(row){
  const select = row.querySelector("[data-material-select]");
  if(select.value === NOVO_MATERIAL){
    const typed = row.querySelector("[data-material-nome]").value.trim();
    // Se digitarem um nome que já existe, usa a grafia cadastrada.
    return craftMaterialNames.find(name => craftKey(name) === craftKey(typed)) || typed;
  }
  return select.value.trim();
}

function receitaMaterialsFromForm(){
  return Array.from(receitaMateriais?.querySelectorAll(".craft-material-row") || []).map(row => ({
    nome:receitaMaterialName(row),
    quantidade:row.querySelector("[data-material-qtd]").value,
    custo_unitario:row.querySelector("[data-material-custo]").value,
  })).filter(item => item.nome || String(item.quantidade).trim());
}

function updateReceitaCostPreview(){
  const total = receitaMaterialsFromForm().reduce((sum, item) => sum + (Number(item.quantidade) || 0) * (Number(item.custo_unitario) || 0), 0);
  setText("receitaCustoPreview", currency(total));
}

function resetReceitaForm(){
  receitaEmEdicaoId = null;
  receitaForm?.reset();
  if(receitaMateriais){
    receitaMateriais.innerHTML = "";
    addReceitaMaterialRow();
  }
  updateReceitaCostPreview();
  if(receitaSubmitBtn) receitaSubmitBtn.textContent = "Adicionar craft";
  if(receitaCancelEditBtn) receitaCancelEditBtn.hidden = true;
  setText("receitaFormKicker", "Novo craft");
  setText("receitaFormTitle", "Adicionar craft");
}

function iniciarEdicaoReceita(id){
  const recipe = craftRecipes.find(item => item.id === id);
  if(!recipe || !receitaForm) return;
  receitaEmEdicaoId = id;
  document.getElementById("r_nome").value = recipe.nome || "";
  document.getElementById("r_rende").value = recipe.rende || 1;
  document.getElementById("r_descricao").value = recipe.descricao || "";
  receitaMateriais.innerHTML = "";
  (recipe.materiais || []).forEach(item => addReceitaMaterialRow(item));
  addReceitaMaterialRow();
  updateReceitaCostPreview();
  if(receitaSubmitBtn) receitaSubmitBtn.textContent = "Salvar alterações";
  if(receitaCancelEditBtn) receitaCancelEditBtn.hidden = false;
  setText("receitaFormKicker", "Editar craft");
  setText("receitaFormTitle", recipe.nome);
  setFeedback(receitaFeedback, "Edite os materiais e clique em Salvar alterações.");
  setDisclosurePanelOpen("craftRecipeFormPanel", true, true);
}

document.getElementById("receitaAddMaterialBtn")?.addEventListener("click", () => addReceitaMaterialRow());
receitaMateriais?.addEventListener("input", updateReceitaCostPreview);
receitaMateriais?.addEventListener("change", event => {
  const select = event.target.closest("[data-material-select]");
  if(!select) return;
  const nameInput = select.parentElement.querySelector("[data-material-nome]");
  const isNew = select.value === NOVO_MATERIAL;
  nameInput.hidden = !isNew;
  if(isNew) nameInput.focus();
  else nameInput.value = "";
  // Escolheu o material na última linha: já abre outra para o próximo.
  const rows = receitaMateriais.querySelectorAll(".craft-material-row");
  if(select.value && rows[rows.length - 1] === select.closest(".craft-material-row")) addReceitaMaterialRow();
  updateReceitaCostPreview();
});
receitaMateriais?.addEventListener("click", event => {
  const button = event.target.closest("[data-remover-material]");
  if(!button) return;
  button.closest(".craft-material-row")?.remove();
  if(!receitaMateriais.querySelector(".craft-material-row")) addReceitaMaterialRow();
  updateReceitaCostPreview();
});
receitaCancelEditBtn?.addEventListener("click", () => {
  resetReceitaForm();
  setFeedback(receitaFeedback, "Edição cancelada.");
});

receitaForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    nome:inputValue("r_nome").trim(),
    rende:Number(inputValue("r_rende") || 1),
    descricao:inputValue("r_descricao").trim(),
    materiais:receitaMaterialsFromForm(),
  };
  if(!payload.materiais.length){
    setFeedback(receitaFeedback, "Adicione pelo menos um material.", true);
    return;
  }
  const editing = receitaEmEdicaoId;
  try{
    setFeedback(receitaFeedback, "Salvando craft...");
    const {res, data} = await fetchJson(editing ? `/api/craft/receitas/${encodeURIComponent(editing)}` : "/api/craft/receitas", {
      method:editing ? "PUT" : "POST",
      headers:csrfHeaders({"Content-Type":"application/json"}),
      body:JSON.stringify(payload),
    });
    setFeedback(receitaFeedback, data.message || data.error || (res.ok ? "Craft salvo." : `Erro ${res.status}.`), !res.ok);
    if(res.ok){
      resetReceitaForm();
      await loadReceitas();
    }
  }catch(error){
    setFeedback(receitaFeedback, `Falha ao salvar craft: ${error.message}`, true);
  }
});

recipeGrid?.addEventListener("click", async event => {
  const editButton = event.target.closest("[data-editar-receita]");
  if(editButton){
    iniciarEdicaoReceita(editButton.dataset.editarReceita);
    return;
  }
  const deleteButton = event.target.closest("[data-apagar-receita]");
  if(!deleteButton) return;
  const recipe = craftRecipes.find(item => item.id === deleteButton.dataset.apagarReceita);
  if(!recipe || !window.confirm(`Remover o craft ${recipe.nome}?`)) return;
  try{
    const {res, data} = await fetchJson(`/api/craft/receitas/${encodeURIComponent(recipe.id)}`, {
      method:"DELETE",
      headers:csrfHeaders(),
    });
    setFeedback(receitaFeedback || craftFeedback, data.message || data.error || "", !res.ok);
    if(res.ok){
      if(receitaEmEdicaoId === recipe.id) resetReceitaForm();
      await loadReceitas();
    }
  }catch(error){
    window.alert(`Falha ao remover o craft: ${error.message}`);
  }
});

async function loadResumo(){
  try{
    const [rc, rv, re, rm] = await Promise.all([
      fetch("/api/resumo"),
      fetch("/api/resumo-vendas"),
      fetch("/api/resumo-encomendas"),
      // Com as salas de meta em stand-by o cartão some da visão geral e o resumo não é pedido.
      canWrite && document.getElementById("statMetasPagas") ? fetch("/api/resumo-metas") : Promise.resolve(null),
    ]);
    const dc = await parseResponse(rc);
    const dv = await parseResponse(rv);
    const de = await parseResponse(re);
    const dm = rm ? await parseResponse(rm) : {};
    const comprado = Number(dc.valor_movimentado ?? 0);
    const vendido = Number(dv.valor_movimentado ?? 0);
    const plural = (n, one, many) => `${integer(n)} ${Number(n) === 1 ? one : many}`;
    setText("statValorCompras", currency(comprado));
    setText("statValorVendas", currency(vendido));
    setText("statSaldo", currency(vendido - comprado));
    setText("statCompras", plural(dc.total_registros ?? 0, "compra", "compras"));
    setText("statVendas", plural(dv.total_registros ?? 0, "venda", "vendas"));
    setText("statValorEncomendas", currency(de.valor_movimentado ?? 0));
    setText("statEncomendas", plural(de.pendentes ?? de.total_registros ?? 0, "pendente", "pendentes"));
    setText("movTotalVendas", currency(vendido));
    setText("movTotalCompras", currency(comprado));
    setText("movSaldo", currency(vendido - comprado));
    const saldo = document.getElementById("movSaldo");
    saldo?.classList.toggle("negative", vendido - comprado < 0);
    document.getElementById("statSaldo")?.classList.toggle("negative", vendido - comprado < 0);
    if(rm) updateMetaCounters(dm.total ?? 0, dm.pagos ?? 0, dm.faltam_confirmar ?? 0, dm.confirmados ?? 0, dm.semana_label ?? "--", dm.nao_pagos ?? 0);
  }catch{}
}

function movRecordTimestamp(item){
  const time = orderCreatedTimestamp(item.data);
  return Number.isNaN(time) ? 0 : time;
}

function movPartyHtml(item){
  const family = familyForOrder(item);
  const linked = Boolean(family?.id || item.familia_id);
  const fallbackName = item.tipo === "venda" ? item.quem_compra : item.quem_vendeu;
  if(!linked) return escapeHtml(fallbackName || "—");
  const icon = family?.icone || item.familia_icone || "🤝";
  const name = family?.nome || item.familia_nome || fallbackName || "Família";
  return `<span class="mov-party"><span aria-hidden="true">${escapeHtml(icon)}</span>${escapeHtml(name)}</span>`;
}

function renderMovimentacoes(){
  if(!movTable) return;
  const colspan = canWrite ? 8 : 7;
  const rows = [
    ...vendasCache.map(item => ({...item, tipo:"venda"})),
    ...comprasCache.map(item => ({...item, tipo:"compra"})),
  ].filter(item => movFiltro === "all" || item.tipo === movFiltro)
    .sort((a, b) => movRecordTimestamp(b) - movRecordTimestamp(a));
  if(!rows.length){
    setTableContent(movTable, `<tr><td colspan="${colspan}" class="table-empty">Nada registrado ainda.</td></tr>`);
    return;
  }
  setTableContent(movTable, rows.map(item => {
    const isVenda = item.tipo === "venda";
    const dirty = String(item.tipo_dinheiro || "").toLowerCase().includes("sujo");
    const note = item.observacao ? `<small class="mov-note">${escapeHtml(item.observacao)}</small>` : "";
    const fromOrder = isVenda && item.encomenda_id ? `<small class="mov-note">Encomenda entregue</small>` : "";
    const editBtn = canWrite
      ? `<button type="button" class="link-edit" data-editar-mov="${escapeHtml(item.tipo)}" data-mov-id="${escapeHtml(item.id)}">Editar</button>`
      : "";
    // Vendas que vieram de encomenda entregue são corrigidas pela aba Encomendas.
    const removeBtn = canWrite && !(isVenda && item.encomenda_id)
      ? `<button type="button" class="link-danger" data-remover-mov="${escapeHtml(item.tipo)}" data-remover-compra="${escapeHtml(item.id)}" data-compra-desc="${escapeHtml(`${item.quantidade}x ${item.produto} — ${currency(item.valor_total)} (${item.data})`)}">Remover</button>`
      : "";
    return `<tr>
      <td>${escapeHtml(String(item.data || "").replace(/(\d{1,2}:\d{2}):\d{2}$/, "$1"))}</td>
      <td><span class="mov-tag ${isVenda ? "venda" : "compra"}">${isVenda ? "Venda" : "Compra"}</span></td>
      <td><span class="mov-product" data-qty=" × ${escapeHtml(item.quantidade)}">${escapeHtml(item.produto)}</span>${note}${fromOrder}</td>
      <td>${movPartyHtml(item)}</td>
      <td>${personHtml(isVenda ? item.quem_vende : item.quem_pediu)}</td>
      <td>${escapeHtml(item.quantidade)}</td>
      <td><strong class="mov-value ${isVenda ? "in" : "out"}">${isVenda ? "+" : "−"} ${currency(item.valor_total)}</strong>${dirty ? `<small class="mov-note">sujo +${escapeHtml(percentLabel(item.percentual_dinheiro_sujo || 30))}%</small>` : ""}</td>
      ${canWrite ? `<td><span class="mov-row-actions">${editBtn}${removeBtn}</span></td>` : ""}
    </tr>`;
  }).join(""));
}

async function loadMovimentacoes(){
  if(!movTable) return;
  try{
    const [compras, vendas] = await Promise.all([fetchJson("/api/compras"), fetchJson("/api/vendas")]);
    const errors = [compras, vendas].filter(result => !result.res.ok).map(result => result.data.error).filter(Boolean);
    comprasCache = compras.res.ok && Array.isArray(compras.data) ? compras.data : [];
    vendasCache = vendas.res.ok && Array.isArray(vendas.data) ? vendas.data : [];
    if(errors.length && !comprasCache.length && !vendasCache.length){
      setTableContent(movTable, `<tr><td colspan="${canWrite ? 8 : 7}">${escapeHtml(errors[0])}</td></tr>`);
      return;
    }
    renderMovimentacoes();
    renderMovProdutosDatalist();
  }catch(error){
    setTableContent(movTable, `<tr><td colspan="${canWrite ? 8 : 7}">Falha ao carregar: ${escapeHtml(error.message)}</td></tr>`);
  }
}

function setMovFiltro(filtro){
  movFiltro = filtro;
  document.querySelectorAll("[data-mov-filter]").forEach(button => {
    const active = button.dataset.movFilter === filtro;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  renderMovimentacoes();
}

document.querySelectorAll("[data-mov-filter]").forEach(button => {
  button.addEventListener("click", () => setMovFiltro(button.dataset.movFilter));
});

function showVendasHistory(){
  setMovFiltro("venda");
  activateView("movimentacoes");
}

function reportMedal(position){
  if(position === 1) return "🥇";
  if(position === 2) return "🥈";
  if(position === 3) return "🥉";
  return `#${position}`;
}

function renderRelatorio(data){
  ultimoRelatorio = data;
  const summary = data?.resumo || {};
  const ranking = Array.isArray(data?.ranking) ? data.ranking : [];

  setText("relatorioTitulo", `Ranking de ${data?.mes_label || "mês selecionado"}`);
  setText("relatorioGangues", integer(summary.gangues || 0));
  setText("relatorioTotalGasto", currency(summary.total_gasto || 0));
  setText("relatorioCompras", integer(summary.compras || 0));
  setText("relatorioEncomendasPendentes", integer(summary.encomendas_pendentes || 0));
  setText("relatorioValorPendente", `${currency(summary.valor_pendente || 0)} em aberto`);
  setText("relatorioSemFamilia", integer(summary.vendas_sem_familia || 0));
  setText("relatorioValorSemFamilia", `${currency(summary.valor_sem_familia || 0)} fora do ranking`);

  if(relatorioDownloadBtn) relatorioDownloadBtn.disabled = false;
  if(relatorioPodio){
    const topThree = ranking.slice(0, 3);
    relatorioPodio.innerHTML = topThree.length ? topThree.map(item => `
      <article class="report-podium-card report-position-${item.posicao}">
        <span class="report-medal">${reportMedal(item.posicao)}</span>
        <div class="report-family-icon">${escapeHtml(item.icone || "🤝")}</div>
        <strong>${escapeHtml(item.nome)}</strong>
        <span class="report-family-owner">Contato: ${escapeHtml(item.responsavel_contato || "A definir")}</span>
        <p>${currency(item.total_gasto)}</p>
        <small>${integer(item.compras)} compra${Number(item.compras) === 1 ? "" : "s"}</small>
      </article>`).join("") : `<div class="report-empty">Nenhuma venda ou encomenda vinculada a uma família neste mês.</div>`;
  }

  if(!ranking.length){
    setTableContent(relatorioTable, `<tr><td colspan="8">Nenhuma gangue com movimentação no período selecionado.</td></tr>`);
    return;
  }

  setTableContent(relatorioTable, ranking.map(item => `
    <tr>
      <td><span class="report-rank">${reportMedal(item.posicao)}</span></td>
      <td>${familyChipHtml({id:item.familia_id, nome:item.nome, icone:item.icone, responsavel_contato:item.responsavel_contato})}</td>
      <td><strong class="report-money">${currency(item.total_gasto)}</strong></td>
      <td>${integer(item.compras)}</td>
      <td>${integer(item.encomendas_finalizadas)}</td>
      <td>${integer(item.encomendas_pendentes)}</td>
      <td>${currency(item.valor_pendente)}</td>
      <td>${integer(item.itens_comprados)}</td>
    </tr>`).join(""));
}

async function loadRelatorio(){
  if(!relatorioMes || !relatorioTable) return;
  const month = relatorioMes.value;
  if(!month) return;
  ultimoRelatorio = null;
  if(relatorioDownloadBtn) relatorioDownloadBtn.disabled = true;
  if(relatorioGerarBtn){
    relatorioGerarBtn.disabled = true;
    relatorioGerarBtn.textContent = "Gerando...";
  }
  setFeedback(relatorioFeedback, "Calculando vendas e encomendas do período...");
  try{
    const {res, data} = await fetchJson(`/api/relatorios/gangues?mes=${encodeURIComponent(month)}`);
    if(!res.ok){
      setFeedback(relatorioFeedback, data.error || "Não foi possível gerar o relatório.", true);
      return;
    }
    renderRelatorio(data);
    setFeedback(relatorioFeedback, `Relatório de ${data.mes_label} gerado em ${data.gerado_em}.`);
  }catch(error){
    setFeedback(relatorioFeedback, `Falha ao gerar relatório: ${error.message}`, true);
  }finally{
    if(relatorioGerarBtn){
      relatorioGerarBtn.disabled = false;
      relatorioGerarBtn.textContent = "Gerar relatório";
    }
  }
}

function reportTxt(data){
  const summary = data?.resumo || {};
  const ranking = Array.isArray(data?.ranking) ? data.ranking : [];
  const lines = [
    "KOKUSAI - RELATÓRIO MENSAL POR GANGUE",
    "============================================================",
    `Período: ${data?.mes_label || data?.mes || "Não informado"}`,
    `Gerado em: ${data?.gerado_em || "Não informado"}`,
    "",
    "RESUMO",
    `Gangues no ranking: ${summary.gangues || 0}`,
    `Total gasto: ${currency(summary.total_gasto || 0)}`,
    `Compras concluídas: ${summary.compras || 0}`,
    `Encomendas entregues: ${summary.encomendas_finalizadas || 0}`,
    `Encomendas pendentes: ${summary.encomendas_pendentes || 0}`,
    `Valor pendente: ${currency(summary.valor_pendente || 0)}`,
    `Vendas sem família: ${summary.vendas_sem_familia || 0} (${currency(summary.valor_sem_familia || 0)})`,
    "",
    "RANKING",
    "------------------------------------------------------------",
  ];

  if(!ranking.length) lines.push("Nenhuma gangue com movimentação no período.");
  ranking.forEach(item => {
    lines.push(
      `${item.posicao}. ${item.icone || "🤝"} ${item.nome}`,
      `   Responsável pelo contato: ${item.responsavel_contato || "A definir"}`,
      `   Total gasto: ${currency(item.total_gasto)}`,
      `   Compras concluídas: ${item.compras}`,
      `   Compras diretas: ${item.compras_diretas}`,
      `   Encomendas entregues: ${item.encomendas_finalizadas}`,
      `   Encomendas pendentes: ${item.encomendas_pendentes}`,
      `   Valor pendente: ${currency(item.valor_pendente)}`,
      `   Itens comprados: ${item.itens_comprados}`,
      ""
    );
  });
  return lines.join("\r\n").trimEnd() + "\r\n";
}

relatorioGerarBtn?.addEventListener("click", loadRelatorio);
relatorioMes?.addEventListener("change", loadRelatorio);
relatorioDownloadBtn?.addEventListener("click", () => {
  if(!ultimoRelatorio) return;
  const blob = new Blob(["\ufeff", reportTxt(ultimoRelatorio)], {type:"text/plain;charset=utf-8"});
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = `kokusai-relatorio-gangues-${ultimoRelatorio.mes || "mensal"}.txt`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(downloadUrl);
});

async function loadEncomendas(){
  if(!encomendasTable) return;
  loadEncomendasEntregues();

  const colspan = 9;
  try{
    const {res, data} = await fetchJson("/api/encomendas");
    if(!res.ok){
      encomendasCache = [];
      updateOrderFilterCount(0);
      setTableContent(encomendasTable, `<tr><td colspan="${colspan}">${escapeHtml(data.error || "Erro ao carregar encomendas.")}</td></tr>`);
      return;
    }
    encomendasCache = Array.isArray(data) ? data : [];
    renderEncomendas();
    renderDashEncomendas();
    renderCraftInputs();
  }catch(error){
    encomendasCache = [];
    updateOrderFilterCount(0);
    setTableContent(encomendasTable, `<tr><td colspan="${colspan}">Falha ao carregar encomendas: ${escapeHtml(error.message)}</td></tr>`);
  }
}

const encomendasEntreguesTable = document.getElementById("encomendasEntreguesTable");
const entreguesBusca = document.getElementById("entreguesBusca");

async function loadEncomendasEntregues(){
  if(!encomendasEntreguesTable) return;
  try{
    const {res, data} = await fetchJson("/api/encomendas/entregues");
    if(!res.ok){
      encomendasEntreguesCache = [];
      setTableContent(encomendasEntreguesTable, `<tr><td colspan="7">${escapeHtml(data.error || "Erro ao carregar encomendas entregues.")}</td></tr>`);
      return;
    }
    encomendasEntreguesCache = Array.isArray(data) ? data : [];
    renderEncomendasEntregues();
  }catch(error){
    encomendasEntreguesCache = [];
    setTableContent(encomendasEntreguesTable, `<tr><td colspan="7">Falha ao carregar encomendas entregues: ${escapeHtml(error.message)}</td></tr>`);
  }
}

function renderEncomendasEntregues(){
  if(!encomendasEntreguesTable) return;
  const term = normalizeFamilyFlyerKey(entreguesBusca?.value);
  const items = encomendasEntreguesCache.filter(item => !term || normalizeFamilyFlyerKey([
    item.familia_nome, item.quem_pediu, item.o_que_pediu, item.quem_negociou, item.observacao,
  ].join(" ")).includes(term));
  const total = encomendasEntreguesCache.length;
  setText("entreguesFilterCount", items.length === total
    ? `${total} ${total === 1 ? "entregue" : "entregues"}`
    : `${items.length} de ${total} entregues`);
  if(!total){
    setTableContent(encomendasEntreguesTable, '<tr><td colspan="7">Nenhuma encomenda entregue ainda.</td></tr>');
    return;
  }
  if(!items.length){
    setTableContent(encomendasEntreguesTable, '<tr><td colspan="7">Nenhuma encomenda entregue encontrada.</td></tr>');
    return;
  }
  setTableContent(encomendasEntreguesTable, items.map(item => {
    const family = familyForOrder(item);
    const familyName = family?.nome || item.familia_nome || item.quem_pediu || "Família não vinculada";
    const linked = Boolean(family?.id || item.familia_id);
    const action = canWrite
      ? `<div class="delivery-actions"><button type="button" class="delivery-edit-btn" data-editar-entregue="${escapeHtml(item.id)}">Editar</button></div>`
      : '<span class="status-badge success">ENTREGUE</span>';
    return `<tr>
      <td>${escapeHtml(String(item.entregue_em || "—").replace(/(\d{1,2}:\d{2}):\d{2}$/, "$1"))}</td>
      <td>${familyChipHtml(family, {nome:familyName, icone:family?.icone || item.familia_icone || "🤝", responsavel:family?.responsavel_contato || item.familia_responsavel || "", linked})}</td>
      <td><div class="order-product-cell">${orderItemsHtml(item)}</div></td>
      <td>${personHtml(item.quem_negociou)}</td>
      <td>${moneyTypeBadge(item.tipo_dinheiro, item.percentual_dinheiro_sujo)}</td>
      <td>${currency(item.valor)}</td>
      <td>${action}</td>
    </tr>`;
  }).join(""));
}

entreguesBusca?.addEventListener("input", renderEncomendasEntregues);
encomendasEntreguesTable?.addEventListener("click", event => {
  if(!canWrite) return;
  const button = event.target.closest("[data-editar-entregue]");
  if(button) iniciarEdicaoEncomenda(button.dataset.editarEntregue, {entregue:true});
});

function renderDashEncomendas(){
  const list = document.getElementById("dashEncomendas");
  if(!list) return;
  const pending = encomendasCache
    .filter(item => String(item.entregue || "").toLowerCase() !== "sim")
    .sort((a, b) => {
      const pa = a.prioridade ? 0 : 1;
      const pb = b.prioridade ? 0 : 1;
      if(pa !== pb) return pa - pb;
      const ta = orderDeadlineTimestamp(a), tb = orderDeadlineTimestamp(b);
      return (Number.isNaN(ta) ? Infinity : ta) - (Number.isNaN(tb) ? Infinity : tb);
    })
    .slice(0, 5);
  if(!pending.length){
    list.innerHTML = '<li class="dash-empty">Nenhuma encomenda pendente.</li>';
    return;
  }
  const now = Date.now();
  list.innerHTML = pending.map(item => {
    const family = familyForOrder(item);
    const deadline = orderDeadlineTimestamp(item);
    const late = !Number.isNaN(deadline) && deadline < now;
    const when = Number.isNaN(deadline)
      ? escapeHtml(item.para_quando || "Sem data")
      : new Date(deadline).toLocaleString("pt-BR", {day:"2-digit", month:"2-digit", hour:"2-digit", minute:"2-digit"});
    const priority = Boolean(item.prioridade);
    return `<li class="${late ? "late" : ""}">
      <span class="dash-list-icon" aria-hidden="true">${escapeHtml(family?.icone || item.familia_icone || "📦")}</span>
      <div><strong>${escapeHtml(family?.nome || item.familia_nome || item.quem_pediu || "Encomenda")}${priority ? ' <em class="dash-flag">Prioridade</em>' : ""}</strong><small>${escapeHtml(item.o_que_pediu || "")}</small></div>
      <span class="dash-when">${late ? "Atrasada · " : ""}${when}</span>
    </li>`;
  }).join("");
}

encomendasBusca?.addEventListener("input", renderEncomendas);
encomendasOrdenacao?.addEventListener("change", renderEncomendas);
encomendasDataInicio?.addEventListener("change", renderEncomendas);
encomendasDataFim?.addEventListener("change", renderEncomendas);
encomendasLimparFiltros?.addEventListener("click", clearOrderFilters);
encomendasQuickFilters.forEach(button => {
  button.addEventListener("click", () => setActiveOrderFilter(button.dataset.orderFilter));
});


async function loadFamilias(){
  if(!familiasGrid) return;
  try{
    const {res, data} = await fetchJson("/api/familias");
    if(!res.ok){
      familiasGrid.innerHTML = `<div class="family-empty">${escapeHtml(data.error || "Erro ao carregar famílias.")}</div>`;
      return;
    }

    const items = Array.isArray(data) ? data : [];
    familiasCache = items;
    atualizarResponsaveisDatalist();
    const abertas = items.filter(item => item.mercado === "Aberto").length;
    setText("familiasTotal", integer(items.length));
    setText("familiasAbertas", integer(abertas));
    setText("familiasFechadas", integer(items.length - abertas));

    if(familiasDatalist){
      familiasDatalist.innerHTML = items.map(item => `<option value="${escapeHtml(item.nome)}"></option>`).join("");
    }
    const familyOptions = items.map(item => {
      const market = familyMarketInfo(item);
      return `<option value="${escapeHtml(item.id)}" ${market.open ? "" : "disabled"}>${escapeHtml(familyOptionLabel(item))}</option>`;
    }).join("");
    if(movFamiliaSelect){
      const selectedFamilyId = movFamiliaSelect.value;
      movFamiliaSelect.innerHTML = `<option value="">Sem família (avulso)</option>${familyOptions}`;
      if(items.some(item => item.id === selectedFamilyId)) movFamiliaSelect.value = selectedFamilyId;
      syncMovFamilyField();
    }
    if(encomendaFamiliaSelect){
      const selectedFamilyId = encomendaFamiliaSelect.value;
      encomendaFamiliaSelect.innerHTML = `<option value="">Selecione a família responsável</option>${familyOptions}`;
      if(items.some(item => item.id === selectedFamilyId)) encomendaFamiliaSelect.value = selectedFamilyId;
      renderFamilySelectionSummary(items.find(item => item.id === encomendaFamiliaSelect.value), encomendaFamilySummary);
    }
    if(!items.length){
      familiasGrid.innerHTML = '<div class="family-empty">Nenhuma família ou gangue cadastrada.</div>';
      return;
    }

    familiasGrid.innerHTML = items.map(item => {
      const market = familyMarketInfo(item);
      const flyerUrls = item.flyer_oculto ? [] : [item.flyer_url, item.flyer_url_2].filter(Boolean);
      const flyer = flyerUrls.length
        ? `<div class="family-flyer ${flyerUrls.length > 1 ? "family-flyer-multiple" : ""}">${flyerUrls.map((url, index) => `<img data-family-flyer src="${escapeHtml(url)}" alt="Flyer ${index + 1} de ${escapeHtml(item.nome)}" referrerpolicy="no-referrer" />`).join("")}</div>`
        : `<div class="family-flyer family-flyer-empty"><span>${escapeHtml(item.icone || "🤝")}</span><small>Sem flyer vinculado</small></div>`;
      const contacts = [item.contato, item.contato_2].filter(Boolean);
      const contactsHtml = contacts.length ? `<div class="family-contacts">${contacts.map((contact, index) => `<div class="family-contact"><button type="button" class="family-contact-toggle" data-toggle-family-contact>Mostrar contato ${index + 1}</button><span data-family-contact-value hidden>${escapeHtml(contact)}</span></div>`).join("")}</div>` : "";
      return `<article class="family-card ${market.className}">
        <div class="family-card-content">
          <div class="family-card-top">
            <div><span class="family-icon">${escapeHtml(item.icone || "🤝")}</span><h4>${escapeHtml(item.nome)}</h4></div>
            <div class="family-card-controls">
              <span class="market-status ${market.className}">${escapeHtml(market.label)}</span>
              ${canWrite ? `<button type="button" class="family-quick-edit" data-editar-familia="${escapeHtml(item.id)}" aria-label="Editar informações de ${escapeHtml(item.nome)}">Editar</button>` : ""}
              ${canWrite ? `<button type="button" class="family-quick-delete" data-apagar-familia="${escapeHtml(item.id)}" aria-label="Excluir permanentemente ${escapeHtml(item.nome)}">Excluir</button>` : ""}
            </div>
          </div>
          <div class="family-responsible-card"><span>Responsável pelo contato</span><strong>${personHtml(item.responsavel_contato || "A definir")}</strong></div>
          <details class="entity-details family-card-details">
            <summary><span>Cadastro e condições</span><b aria-hidden="true">+</b></summary>
            <div class="entity-details-body">
              ${flyer}
              <div class="family-price-grid">
                <div><span>Nosso valor</span><p>${escapeHtml(item.preco_venda_para_familia || "Não informado")}</p></div>
                <div><span>Valor deles</span><p>${escapeHtml(item.preco_compra_da_familia || "Não informado")}</p></div>
              </div>
              ${contactsHtml}
              ${item.observacao ? `<p class="family-note">${escapeHtml(item.observacao)}</p>` : ""}
              ${canWrite && flyerUrls.length ? `<div class="family-actions"><button type="button" class="family-flyer-delete-btn" data-remover-flyer="${escapeHtml(item.id)}">Remover flyers</button></div>` : ""}
            </div>
          </details>
        </div>
      </article>`;
    }).join("");

    familiasGrid.querySelectorAll("img[data-family-flyer]").forEach(image => {
      image.addEventListener("error", () => {
        const container = image.closest(".family-flyer");
        image.remove();
        if(container && !container.querySelector("img[data-family-flyer]")){
          container.innerHTML = '<span>🖼️</span><small>Flyers indisponíveis</small>';
          container.classList.add("family-flyer-empty");
        }else{
          container?.classList.remove("family-flyer-multiple");
        }
      }, {once:true});
    });
  }catch(error){
    familiasGrid.innerHTML = `<div class="family-empty">Falha ao carregar famílias: ${escapeHtml(error.message)}</div>`;
  }
}

async function loadReunioes(){
  if(!reunioesGrid) return;
  try{
    const {res, data} = await fetchJson("/api/reunioes");
    if(!res.ok){ reunioesGrid.innerHTML = `<div class="meeting-empty">${escapeHtml(data.error || "Erro ao carregar reuniões.")}</div>`; return; }
    const items = Array.isArray(data) ? data : [];
    reunioesCache = items;
    atualizarResponsaveisDatalist();
    const finalizadas = items.filter(item => item.status === "Finalizada").length;
    const canceladas = items.filter(item => item.status === "Cancelada").length;
    const agendadas = items.length - finalizadas - canceladas;
    setText("reunioesAgendadas", integer(agendadas));
    setText("reunioesFinalizadas", integer(finalizadas));
    setText("reunioesCanceladas", integer(canceladas));
    if(!items.length){ reunioesGrid.innerHTML = '<div class="meeting-empty">Nenhuma reunião agendada até o momento.</div>'; return; }
    reunioesGrid.innerHTML = items.map(item => {
      const done = item.status === "Finalizada";
      const canceled = item.status === "Cancelada";
      const pending = item.status === "Aguardando confirmação";
      const statusClass = done ? "finished" : (canceled ? "canceled" : (pending ? "pending" : "scheduled"));
      const statusLabel = done ? "Finalizada" : (canceled ? "Cancelada" : (pending ? "Aguardando confirmação" : "Agendada"));
      const date = item.data ? new Date(`${item.data}T12:00:00`) : null;
      const dateLabel = date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("pt-BR", {weekday:"short", day:"2-digit", month:"short"}) : item.data;
      const relationship = item.responsavel_contato
        ? `<div class="meeting-relationship"><span>Responsável pelo contato</span><strong>${personHtml(item.responsavel_contato)}</strong></div>`
        : "";
      const extraDetails = item.local || item.pauta || done || canceled || canWrite;
      return `<article class="meeting-card ${statusClass}">
        <div class="meeting-icon">${escapeHtml(item.icone || "🤝")}</div>
        <div class="meeting-card-content">
          <div class="meeting-card-top"><span class="meeting-status ${statusClass}">${statusLabel}</span><span class="meeting-gang">${escapeHtml(item.gangue)}</span></div>
          <h4>${escapeHtml(item.titulo)}</h4>
          ${relationship}
          <div class="meeting-details"><span>📆 ${escapeHtml(dateLabel || "--")}</span><span>🕒 ${escapeHtml(item.horario || "--")}</span></div>
          ${extraDetails ? `<details class="entity-details meeting-card-details">
            <summary><span>Ver detalhes</span><b aria-hidden="true">+</b></summary>
            <div class="entity-details-body">
              ${item.local ? `<div class="meeting-location">📍 ${escapeHtml(item.local)}</div>` : ""}
              ${item.pauta ? `<p>${escapeHtml(item.pauta)}</p>` : ""}
              ${done ? `<small>Concluída em ${escapeHtml(item.finalizada_em || "--")}</small>` : ""}
              ${canceled ? `<small class="meeting-canceled-at">Cancelada em ${escapeHtml(item.finalizada_em || "--")}</small>` : ""}
              ${canWrite ? `<div class="meeting-actions"><button class="meeting-edit-btn" type="button" data-editar-reuniao="${escapeHtml(item.id)}">Editar</button>${done || canceled ? "" : `<button class="meeting-cancel-btn" type="button" data-cancelar-reuniao="${escapeHtml(item.id)}">Cancelar</button><button class="meeting-finish-btn" type="button" data-finalizar-reuniao="${escapeHtml(item.id)}">Finalizar</button>`}</div>` : ""}
            </div>
          </details>` : ""}
        </div>
      </article>`;
    }).join("");
  }catch(error){ reunioesGrid.innerHTML = `<div class="meeting-empty">Falha ao carregar reuniões: ${escapeHtml(error.message)}</div>`; }
}

function metaStatusClass(status){
  const value = String(status || "Pendente").toLowerCase();
  if(value === "pago") return "paid";
  if(value === "enviado") return "sent";
  if(value === "recusado" || value === "não pago" || value === "nao pago") return "rejected";
  return "pending";
}

function metaStatusLabel(item){
  return item?.status === "Pago" && item?.atrasado ? "Pago com atraso" : (item?.status || "Pendente");
}

const META_LATE_TAG = '<em class="meta-late-tag">Atrasada</em>';

function renderMetaRooms(){
  if(!metaRoomsGrid) return;
  const term = String(metaRoomsSearch?.value || "").trim().toLocaleLowerCase("pt-BR");
  const rooms = metaRoomsCache.filter(room => !term || `${room.display_name} ${room.username}`.toLocaleLowerCase("pt-BR").includes(term));
  if(!rooms.length){
    metaRoomsGrid.innerHTML = '<div class="meta-empty-state">Nenhuma sala encontrada.</div>';
    return;
  }
  metaRoomsGrid.innerHTML = rooms.map(room => {
    const unpaidStreak = integer(room.consecutive_unpaid_weeks || 0);
    const paymentAlert = room.payment_warning
      ? `<small class="meta-payment-alert" title="${unpaidStreak} semanas consecutivas sem meta paga">! ${unpaidStreak} semanas</small>`
      : "";
    return `
    <button type="button" class="meta-room-list-item ${room.user_id === selectedMetaRoomUserId ? "active" : ""} ${room.payment_warning ? "has-payment-warning" : ""} ${room.atrasado ? "is-late" : ""}" data-meta-room-user="${escapeHtml(room.user_id)}">
      <span class="meta-room-avatar">${room.avatar ? personAvatarImg(room.avatar, "") : escapeHtml(String(room.display_name || "?").slice(0, 1).toUpperCase())}</span>
      <span class="meta-room-person"><strong>${escapeHtml(room.display_name)}</strong><small>@${escapeHtml(room.username)}</small></span>
      <span class="meta-room-list-info"><span class="meta-status-badge ${metaStatusClass(room.status)}">${escapeHtml(metaStatusLabel(room))}</span>${room.atrasado ? '<span class="meta-late-badge">Atrasada</span>' : ""}<small>${integer(room.photo_count || 0)} foto(s)</small>${paymentAlert}</span>
    </button>`;
  }).join("");
}

async function loadMetaRoomDetail(userId){
  if(!metaRoomDetail) return;
  selectedMetaRoomUserId = userId;
  renderMetaRooms();
  metaRoomDetail.classList.remove("meta-room-detail-empty");
  metaRoomDetail.innerHTML = '<div class="meta-empty-state">Carregando sala...</div>';
  try{
    const weekQuery = activeMetaWeek?.semana_inicio ? `?week_start=${encodeURIComponent(activeMetaWeek.semana_inicio)}` : "";
    const {res, data} = await fetchJson(`/api/meta-rooms/${encodeURIComponent(userId)}${weekQuery}`);
    if(!res.ok){ metaRoomDetail.innerHTML = `<div class="meta-empty-state">${escapeHtml(data.error || "Erro ao abrir sala.")}</div>`; return; }
    const submission = data.submission || {};
    const photos = Array.isArray(data.photos) ? data.photos : [];
    const history = Array.isArray(data.history) ? data.history : [];
    const photosHtml = photos.length
      ? `<div class="admin-meta-photo-grid">${photos.map((photo, index) => `<a href="${escapeHtml(photo.url)}" target="_blank" rel="noopener" class="${photo.atrasada ? "is-late" : ""}"><img src="${escapeHtml(photo.url)}" alt="Comprovante ${index + 1} de ${escapeHtml(data.member.display_name)}" /><span>Foto ${index + 1}${photo.atrasada ? ` ${META_LATE_TAG}` : ""}</span></a>`).join("")}</div>`
      : '<div class="meta-empty-state compact">Nenhuma foto enviada nesta semana.</div>';
    const historyHtml = history.length
      ? history.map(item => `<tr><td>${escapeHtml(item.week_start)} até ${escapeHtml(item.week_end)}</td><td>${integer(item.photo_count || 0)}</td><td><span class="meta-status-badge ${metaStatusClass(item.status)}">${escapeHtml(metaStatusLabel(item))}</span>${item.atrasado ? ` ${META_LATE_TAG}` : ""}</td><td>${escapeHtml(item.reviewed_at || "—")}</td></tr>`).join("")
      : '<tr><td colspan="4">Nenhum histórico ainda.</td></tr>';
    const unpaidStreak = integer(data.payment_monitor?.consecutive_unpaid_weeks || 0);
    const paymentWarningHtml = data.payment_monitor?.warning
      ? `<aside class="meta-payment-warning admin-payment-warning"><span class="meta-payment-warning-icon" aria-hidden="true">!</span><div><strong>Atenção: ${unpaidStreak} semanas sem meta paga</strong><p>O aviso considera somente semanas já finalizadas e consecutivas.</p></div></aside>`
      : "";
    const latePhotos = photos.filter(photo => photo.atrasada).length;
    const lateWarningHtml = submission.atrasado
      ? `<aside class="meta-late-banner admin-late-banner" role="alert"><span class="meta-payment-warning-icon" aria-hidden="true">!</span><div><strong>Meta atrasada nesta semana</strong><p>${latePhotos
          ? `${integer(latePhotos)} comprovante(s) enviado(s) depois do prazo de ${escapeHtml(submission.week_end)} às 23:59.`
          : "Pagamento confirmado pela administração depois do prazo."}</p></div></aside>`
      : "";
    const reviewAllowed = Boolean(activeMetaWeek?.review_mode && !activeMetaWeek?.closed);
    const reviewPanel = reviewAllowed
      ? `<div class="meta-review-panel"><label for="metaAdminNote">Observação para o membro</label><textarea id="metaAdminNote" placeholder="Opcional: orientação ou justificativa">${escapeHtml(submission.admin_note || "")}</textarea><div class="meta-review-actions"><button type="button" class="meta-review-paid" data-meta-review="Pago" data-submission-id="${escapeHtml(submission.id)}">✓ Marcar pago</button><button type="button" class="meta-review-late" data-meta-review="Pago" data-meta-late="1" data-submission-id="${escapeHtml(submission.id)}">✓ Pago com atraso</button><button type="button" class="meta-review-rejected" data-meta-review="Não pago" data-submission-id="${escapeHtml(submission.id)}">✕ Marcar não pago</button><button type="button" class="meta-review-pending" data-meta-review="Pendente" data-submission-id="${escapeHtml(submission.id)}">Voltar para pendente</button></div></div>`
      : `<div class="meta-empty-state compact">${activeMetaWeek?.closed ? "Esta semana já foi finalizada e está bloqueada." : "A conferência será liberada após quarta-feira às 23:59."}</div>`;

    metaRoomDetail.innerHTML = `
      <div class="meta-room-detail-head">
        <div class="meta-detail-person">
          <span class="meta-detail-avatar">${data.member.avatar ? personAvatarImg(data.member.avatar, "") : escapeHtml(String(data.member.display_name || "?").slice(0, 1).toUpperCase())}</span>
          <div><p class="panel-kicker">Sala individual</p><h3>${escapeHtml(data.member.display_name)}</h3><small>@${escapeHtml(data.member.username)}${data.member.apelido ? ` · ${escapeHtml(data.member.apelido)}` : ""}</small></div>
        </div>
        <span class="meta-status-badge ${metaStatusClass(submission.status)}">${escapeHtml(metaStatusLabel(submission))}</span>
      </div>
      ${lateWarningHtml}
      ${paymentWarningHtml}
      <div class="meta-detail-week"><span>Semana</span><strong>${escapeHtml(submission.week_start)} até ${escapeHtml(submission.week_end)}</strong><small>${integer(photos.length)} foto(s) enviada(s)</small></div>
      ${photosHtml}
      ${canWrite ? reviewPanel : (submission.admin_note ? `<p class="family-note">Observação: ${escapeHtml(submission.admin_note)}</p>` : "")}
      <div class="meta-detail-history"><div class="panel-head"><div><p class="panel-kicker">Histórico</p><h3>Semanas anteriores</h3></div></div><div class="table-wrap"><table class="responsive-table"><thead><tr><th>Semana</th><th>Fotos</th><th>Status</th><th>Revisado</th></tr></thead><tbody>${historyHtml}</tbody></table></div></div>`;
  }catch(error){
    metaRoomDetail.innerHTML = `<div class="meta-empty-state">Falha ao abrir sala: ${escapeHtml(error.message)}</div>`;
  }
}

metaRoomsGrid?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-meta-room-user]");
  if(button) loadMetaRoomDetail(button.dataset.metaRoomUser);
});

metaRoomsSearch?.addEventListener("input", renderMetaRooms);

function closeMetaReviewConfirm(){
  if(!metaReviewConfirm) return;
  metaReviewConfirm.hidden = true;
  metaReviewConfirm.dataset.status = "";
  pendingMetaReview = null;
  if(metaConfirmPreviousFocus?.isConnected) metaConfirmPreviousFocus.focus();
  metaConfirmPreviousFocus = null;
}

function openMetaReviewConfirm(button, status){
  if(!metaReviewConfirm || !metaReviewConfirmTitle || !metaReviewConfirmText || !metaReviewConfirmSubmit){
    submitMetaReview(button, status);
    return;
  }
  const member = metaRoomsCache.find(room => room.user_id === selectedMetaRoomUserId);
  const memberName = member?.display_name || "esta pessoa";
  const isPaid = status === "Pago";
  const isLate = isPaid && button.dataset.metaLate === "1";
  pendingMetaReview = {button, status};
  metaConfirmPreviousFocus = document.activeElement;
  metaReviewConfirm.dataset.status = isPaid ? "paid" : "unpaid";
  if(metaReviewConfirmIcon) metaReviewConfirmIcon.textContent = isPaid ? "✓" : "!";
  metaReviewConfirmTitle.textContent = isLate ? "Confirmar meta paga com atraso?" : isPaid ? "Confirmar meta paga?" : "Confirmar meta não paga?";
  metaReviewConfirmText.textContent = isLate
    ? `${memberName} ficará como pago com atraso nesta semana, marcado em vermelho no fechamento.`
    : isPaid
      ? `${memberName} ficará como pago nesta semana.`
      : `${memberName} ficará como não pago nesta semana.`;
  metaReviewConfirmSubmit.textContent = isPaid ? "Confirmar pagamento" : "Confirmar não pagamento";
  metaReviewConfirm.hidden = false;
  requestAnimationFrame(() => metaReviewConfirmSubmit.focus());
}

async function submitMetaReview(button, status){
  if(!button?.isConnected || !canWrite) return;
  const buttons = metaRoomDetail.querySelectorAll("[data-meta-review]");
  buttons.forEach(item => item.disabled = true);
  try{
    const {res, data} = await fetchJson(`/api/meta-rooms/${encodeURIComponent(button.dataset.submissionId)}/status`, {
      method:"POST",
      headers:csrfHeaders({"Content-Type":"application/json"}),
      body:JSON.stringify({status, atrasado:button.dataset.metaLate === "1", admin_note:inputValue("metaAdminNote").trim()}),
    });
    setFeedback(metasFeedback, data.message || (res.ok ? "Status atualizado." : "Erro ao revisar meta."), !res.ok);
    if(res.ok){
      await Promise.all([loadMetas(), loadResumo()]);
    }
  }catch(error){ setFeedback(metasFeedback, `Falha ao revisar meta: ${error.message}`, true); }
  finally{ buttons.forEach(item => item.disabled = false); }
}

metaRoomDetail?.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-meta-review]");
  if(!button || !canWrite) return;
  const status = button.dataset.metaReview;
  if(["Pago", "Não pago"].includes(status)){
    openMetaReviewConfirm(button, status);
    return;
  }
  await submitMetaReview(button, status);
});

metaReviewConfirmCancel?.addEventListener("click", closeMetaReviewConfirm);
metaReviewConfirmSubmit?.addEventListener("click", async () => {
  const review = pendingMetaReview;
  if(!review) return;
  closeMetaReviewConfirm();
  await submitMetaReview(review.button, review.status);
});
metaReviewConfirm?.addEventListener("click", event => {
  if(event.target === metaReviewConfirm) closeMetaReviewConfirm();
});
familyDeleteConfirmInput?.addEventListener("input", syncFamilyDeleteConfirmation);
familyDeleteConfirmCancel?.addEventListener("click", closeFamilyDeleteConfirm);
familyDeleteConfirmSubmit?.addEventListener("click", submitFamilyDelete);
familyDeleteConfirm?.addEventListener("click", event => {
  if(event.target === familyDeleteConfirm) closeFamilyDeleteConfirm();
});
document.addEventListener("keydown", event => {
  if(event.key === "Escape" && metaReviewConfirm && !metaReviewConfirm.hidden) closeMetaReviewConfirm();
  if(event.key === "Escape" && familyDeleteConfirm && !familyDeleteConfirm.hidden) closeFamilyDeleteConfirm();
  if(event.key === "Enter" && familyDeleteConfirm && !familyDeleteConfirm.hidden && !familyDeleteConfirmSubmit?.disabled){
    event.preventDefault();
    submitFamilyDelete();
  }
});

finalizeMetaWeekBtn?.addEventListener("click", async () => {
  if(!activeMetaWeek?.semana_inicio || !activeMetaWeek?.can_finalize) return;
  if(!window.confirm(`Finalizar a semana ${activeMetaWeek.semana_label}? Os resultados serão bloqueados e um TXT será baixado neste computador.`)) return;
  finalizeMetaWeekBtn.disabled = true;
  finalizeMetaWeekBtn.textContent = "Gerando log...";
  try{
    const response = await fetch("/api/meta-weeks/finalize", {
      method:"POST",
      headers:csrfHeaders({"Content-Type":"application/json"}),
      body:JSON.stringify({week_start:activeMetaWeek.semana_inicio}),
    });
    if(!response.ok){
      const data = await parseResponse(response);
      throw new Error(data.error || "Não foi possível finalizar a semana.");
    }
    const blob = await response.blob();
    const disposition = response.headers.get("Content-Disposition") || "";
    const filenameMatch = disposition.match(/filename="?([^";]+)"?/i);
    const filename = filenameMatch?.[1] || `kokusai-metas-${activeMetaWeek.semana_inicio.replaceAll("/", "-")}.txt`;
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(downloadUrl);
    setFeedback(metasFeedback, "Semana finalizada. O log TXT foi baixado neste computador.");
    selectedMetaRoomUserId = null;
    await Promise.all([loadMetas(), loadResumo()]);
  }catch(error){
    setFeedback(metasFeedback, error.message, true);
    finalizeMetaWeekBtn.disabled = false;
    finalizeMetaWeekBtn.textContent = "Finalizar semana e baixar TXT";
  }
});

async function loadMetas(){
  if(!metaRoomsGrid) return;
  try{
    const {res, data} = await fetchJson("/api/meta-rooms");
    if(!res.ok){
      metaRoomsGrid.innerHTML = `<div class="meta-empty-state">${escapeHtml(data.error || "Erro ao carregar salas de meta.")}</div>`;
      setFeedback(metasFeedback, data.error || "Erro ao carregar salas de meta.", true);
      return;
    }
    metaRoomsCache = Array.isArray(data.rooms) ? data.rooms : [];
    activeMetaWeek = data.week || null;
    const pagos = metaRoomsCache.filter(room => room.status === "Pago").length;
    const naoPagos = metaRoomsCache.filter(room => room.status === "Não pago").length;
    const pendingReviews = metaRoomsCache.filter(room => !["Pago", "Não pago"].includes(room.status)).length;
    updateMetaCounters(metaRoomsCache.length, pagos, pendingReviews, pagos, data.week?.semana_label || "--", naoPagos);
    if(metaCycleDeadline) metaCycleDeadline.textContent = `Pagamento até ${data.week?.prazo_pagamento || "quarta-feira às 23:59"} • conferência em ${data.week?.data_conferencia || "quinta-feira"}`;
    if(metaCycleStatus){
      if(data.week?.closed){
        metaCycleStatus.textContent = `Semana finalizada em ${data.week.closure?.closed_at || "--"} por ${data.week.closure?.closed_by || "admin"}`;
      }else if(data.week?.review_mode){
        const lateCount = integer(data.week?.late_count || 0);
        const lateNote = data.week?.late_count ? ` • ${lateCount} meta(s) atrasada(s)` : "";
        metaCycleStatus.textContent = (pendingReviews ? `Conferência aberta: faltam revisar ${pendingReviews} pessoa(s)` : "Conferência concluída: semana pronta para finalizar") + lateNote;
      }else{
        metaCycleStatus.textContent = "Período aberto para envio dos comprovantes";
      }
    }
    if(finalizeMetaWeekBtn){
      finalizeMetaWeekBtn.disabled = !data.week?.can_finalize;
      finalizeMetaWeekBtn.textContent = data.week?.closed
        ? "Semana finalizada"
        : data.week?.review_mode && pendingReviews
          ? `Revise ${pendingReviews} pessoa(s)`
          : data.week?.review_mode
            ? "Finalizar semana e baixar TXT"
            : "Fechamento disponível na quinta";
    }
    renderMetaRooms();
    if(selectedMetaRoomUserId && metaRoomsCache.some(room => room.user_id === selectedMetaRoomUserId)){
      await loadMetaRoomDetail(selectedMetaRoomUserId);
    }
  }catch(error){
    metaRoomsGrid.innerHTML = `<div class="meta-empty-state">Falha ao carregar salas: ${escapeHtml(error.message)}</div>`;
  }
}

/* ===== Registro Baú ===== */
const BAU_PAGE_SIZE = 24;
const BAU_MAX_FILE_BYTES = 10 * 1024 * 1024;
const bauView = document.getElementById("registro-bau");
const bauUploadZone = document.getElementById("bauUploadZone");
const bauPhotoInput = document.getElementById("bauPhotoInput");
const bauSelectionPreview = document.getElementById("bauSelectionPreview");
const bauLegendaInput = document.getElementById("bauLegenda");
const bauResponsavelInput = document.getElementById("bauResponsavel");
const bauStatusFilter = document.getElementById("bauStatusFilter");
const BAU_RESPONSAVEL_KEY = "kokusai.bau.responsavel";
const bauSelectedCounter = document.getElementById("bauSelectedCounter");
const bauUploadBtn = document.getElementById("bauUploadBtn");
const bauFeedback = document.getElementById("bauFeedback");
const bauGrid = document.getElementById("bauGrid");
const bauCount = document.getElementById("bauCount");
const bauMonthFilter = document.getElementById("bauMonthFilter");
const bauLoadMore = document.getElementById("bauLoadMore");
const bauLightbox = document.getElementById("bauLightbox");
const bauLightboxImg = document.getElementById("bauLightboxImg");
const bauLightboxCaption = document.getElementById("bauLightboxCaption");
const bauLightboxClose = document.getElementById("bauLightboxClose");

const bauState = {items: [], total: 0, month: "", archived: false, archivedTotal: 0, loading: false, uploading: false};

// Lembra neste aparelho o nome de quem costuma registrar (só por conveniência).
function savedBauResponsavel(){
  try{ return localStorage.getItem(BAU_RESPONSAVEL_KEY) || ""; }catch{ return ""; }
}
function rememberBauResponsavel(name){
  try{ if(name) localStorage.setItem(BAU_RESPONSAVEL_KEY, name); }catch{ /* sem armazenamento */ }
}
if(bauResponsavelInput && !bauResponsavelInput.value) bauResponsavelInput.value = savedBauResponsavel();
let bauSelected = []; // [{file, previewUrl}]

function isBauImage(file){
  return /^image\/(jpeg|jpg|png|webp)$/i.test(file.type || "") || /\.(jpe?g|png|webp)$/i.test(file.name || "");
}

function bauSignature(file){
  return `${file.name}|${file.size}|${file.lastModified}`;
}

function bauMonthLabel(value){
  const [year, month] = String(value || "").split("-").map(Number);
  if(!year || !month) return String(value || "");
  const label = new Date(year, month - 1, 1).toLocaleDateString("pt-BR", {month:"long", year:"numeric"});
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function clearBauSelection(){
  bauSelected.forEach(item => URL.revokeObjectURL(item.previewUrl));
  bauSelected = [];
  renderBauSelection();
}

function renderBauSelection(){
  if(!bauSelectionPreview) return;
  bauSelectionPreview.textContent = "";
  bauSelectionPreview.hidden = bauSelected.length === 0;
  bauSelected.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "member-selected-photo";
    const img = document.createElement("img");
    img.src = item.previewUrl;
    img.alt = `Prévia da foto ${index + 1}`;
    const info = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = `Foto ${index + 1}`;
    const name = document.createElement("small");
    name.textContent = item.file.name || "Imagem colada";
    info.append(title, name);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.dataset.bauRemove = String(index);
    remove.setAttribute("aria-label", `Remover foto ${index + 1} da seleção`);
    remove.textContent = "×";
    card.append(img, info, remove);
    bauSelectionPreview.append(card);
  });
  const total = bauSelected.length;
  if(bauSelectedCounter){
    bauSelectedCounter.textContent = total
      ? `${total} foto${total === 1 ? " selecionada" : "s selecionadas"}`
      : "Nenhuma foto selecionada";
  }
  bauUploadZone?.classList.toggle("has-files", total > 0);
  if(bauUploadBtn) bauUploadBtn.disabled = total === 0 || bauState.uploading;
}

function addBauFiles(fileList){
  const incoming = Array.from(fileList || []).filter(Boolean);
  if(!incoming.length) return;
  const known = new Set(bauSelected.map(item => bauSignature(item.file)));
  let rejectedType = 0, rejectedSize = 0;
  incoming.forEach(file => {
    if(!isBauImage(file)){ rejectedType += 1; return; }
    if(file.size > BAU_MAX_FILE_BYTES){ rejectedSize += 1; return; }
    const signature = bauSignature(file);
    if(known.has(signature)) return;
    known.add(signature);
    bauSelected.push({file, previewUrl: URL.createObjectURL(file)});
  });
  renderBauSelection();
  const warnings = [];
  if(rejectedType) warnings.push("Use somente imagens JPG, PNG ou WEBP.");
  if(rejectedSize) warnings.push("Cada foto deve ter no máximo 10 MB.");
  if(warnings.length) setFeedback(bauFeedback, warnings.join(" "), true);
}

function bauCardHtml(item){
  const id = escapeHtml(item.id);
  const caption = item.legenda
    ? `<p class="bau-caption">${escapeHtml(item.legenda)}</p>`
    : '<p class="bau-caption bau-no-caption">Sem legenda</p>';
  const quem = item.responsavel || item.registrado_por || "—";
  let actions = "";
  if(canWrite){
    actions = item.arquivado
      ? `<div class="bau-card-actions"><button type="button" class="ghost-btn" data-bau-restore="${id}">Restaurar</button></div>`
      : `<div class="bau-card-actions"><button type="button" class="ghost-btn" data-bau-edit="${id}">Editar legenda</button><button type="button" class="danger-btn" data-bau-delete="${id}">Arquivar</button></div>`;
  }
  const archivedNote = item.arquivado
    ? `<small class="bau-archived-note">Arquivada em ${escapeHtml(item.arquivado_em || "—")} por ${escapeHtml(item.arquivado_por || "—")}</small>`
    : "";
  return `<article class="bau-card${item.arquivado ? " is-archived" : ""}">
    <button type="button" class="bau-thumb" data-bau-open="${id}" aria-label="Ampliar foto">
      <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.legenda || "Foto do baú")}" loading="lazy" />
    </button>
    <div class="bau-card-body">
      ${caption}
      <small class="bau-meta">${escapeHtml(item.created_at)} · registrado por ${personHtml(quem)}</small>
      ${archivedNote}
    </div>
    ${actions}
  </article>`;
}

function renderBauMonths(months){
  if(!bauMonthFilter) return;
  const current = bauState.month;
  const options = ['<option value="">Todos os meses</option>']
    .concat((months || []).map(item => `<option value="${escapeHtml(item.mes)}">${escapeHtml(bauMonthLabel(item.mes))} (${integer(item.total)})</option>`));
  bauMonthFilter.innerHTML = options.join("");
  bauMonthFilter.value = (months || []).some(item => item.mes === current) ? current : "";
  bauState.month = bauMonthFilter.value;
}

function renderBauGrid(hasMore){
  if(!bauGrid) return;
  if(bauCount) bauCount.textContent = `${bauState.total} foto${bauState.total === 1 ? "" : "s"}${bauState.archived ? (bauState.total === 1 ? " arquivada" : " arquivadas") : ""}`;
  const galleryTitle = document.getElementById("bauGalleryTitle");
  if(galleryTitle) galleryTitle.textContent = bauState.archived ? "Fotos arquivadas" : "Fotos registradas";
  if(bauStatusFilter){
    const archivedOption = bauStatusFilter.querySelector('option[value="1"]');
    if(archivedOption) archivedOption.textContent = `Arquivadas (${integer(bauState.archivedTotal)})`;
  }
  bauGrid.innerHTML = bauState.items.length
    ? bauState.items.map(bauCardHtml).join("")
    : `<div class="meta-empty-state">${bauState.archived ? "Nenhuma foto arquivada." : "Nenhuma foto registrada ainda."}</div>`;
  if(bauLoadMore){
    bauLoadMore.hidden = !hasMore;
    bauLoadMore.disabled = false;
  }
}

async function loadBau({append = false} = {}){
  if(!bauGrid || bauState.loading) return;
  bauState.loading = true;
  try{
    const params = new URLSearchParams({offset: String(append ? bauState.items.length : 0), limit: String(BAU_PAGE_SIZE)});
    if(bauState.month) params.set("mes", bauState.month);
    if(bauState.archived) params.set("arquivadas", "1");
    const {res, data} = await fetchJson(`/api/bau?${params.toString()}`);
    if(!res.ok){
      bauGrid.innerHTML = `<div class="meta-empty-state">${escapeHtml(data.error || "Erro ao carregar o registro do baú.")}</div>`;
      if(bauLoadMore) bauLoadMore.hidden = true;
      return;
    }
    bauState.items = append ? bauState.items.concat(data.items || []) : (data.items || []);
    bauState.total = data.total || 0;
    bauState.archivedTotal = data.total_arquivadas || 0;
    renderBauMonths(data.months);
    renderBauGrid(Boolean(data.has_more));
  }catch(error){
    bauGrid.innerHTML = `<div class="meta-empty-state">Falha ao carregar o registro do baú: ${escapeHtml(error.message)}</div>`;
  }finally{
    bauState.loading = false;
  }
}

async function uploadBauSelection(){
  if(!bauSelected.length || bauState.uploading) return;
  const responsavel = (bauResponsavelInput?.value || "").trim();
  if(!responsavel){
    setFeedback(bauFeedback, "Informe quem está registrando antes de enviar.", true);
    bauResponsavelInput?.focus();
    return;
  }
  rememberBauResponsavel(responsavel);
  bauState.uploading = true;
  if(bauUploadBtn) bauUploadBtn.disabled = true;
  const legenda = (bauLegendaInput?.value || "").trim();
  const queue = [...bauSelected];
  const failed = [];
  let sent = 0;
  for(const item of queue){
    setFeedback(bauFeedback, `Enviando foto ${sent + failed.length + 1} de ${queue.length}...`);
    try{
      const body = new FormData();
      body.append("photo", item.file, item.file.name || "imagem.png");
      body.append("legenda", legenda);
      body.append("responsavel", responsavel);
      const {res, data} = await fetchJson("/api/bau/photos", {method:"POST", headers: csrfHeaders(), body});
      if(!res.ok) throw new Error(data.error || "Falha ao enviar a foto.");
      sent += 1;
      URL.revokeObjectURL(item.previewUrl);
      bauSelected = bauSelected.filter(selected => selected !== item);
    }catch(error){
      failed.push(`${item.file.name || "Imagem colada"}: ${error.message}`);
    }
  }
  bauState.uploading = false;
  renderBauSelection();
  if(sent && bauLegendaInput && !failed.length) bauLegendaInput.value = "";
  if(failed.length){
    setFeedback(bauFeedback, `${sent} enviada(s). Não foi possível enviar: ${failed.join(" | ")}`, true);
  }else{
    setFeedback(bauFeedback, `${sent} foto${sent === 1 ? "" : "s"} registrada${sent === 1 ? "" : "s"} com sucesso.`);
  }
  if(sent) await loadBau();
}

function openBauLightbox(item){
  if(!bauLightbox || !item) return;
  bauLightboxImg.src = item.url;
  bauLightboxImg.alt = item.legenda || "Foto do baú";
  const quem = item.responsavel || item.registrado_por || "—";
  bauLightboxCaption.textContent = [item.legenda, `${item.created_at} · registrado por ${quem}`, item.arquivado ? `arquivada em ${item.arquivado_em} por ${item.arquivado_por}` : ""].filter(Boolean).join(" — ");
  bauLightbox.hidden = false;
  bauLightboxClose?.focus();
}

function closeBauLightbox(){
  if(!bauLightbox || bauLightbox.hidden) return;
  bauLightbox.hidden = true;
  bauLightboxImg.removeAttribute("src");
}

async function editBauCaption(item){
  if(!canWrite || !item) return;
  const next = window.prompt("Legenda da foto (até 200 caracteres):", item.legenda || "");
  if(next === null) return;
  const {res, data} = await fetchJson(`/api/bau/photos/${encodeURIComponent(item.id)}`, {
    method:"PUT",
    headers: csrfHeaders({"Content-Type":"application/json"}),
    body: JSON.stringify({legenda: next}),
  });
  if(!res.ok){ window.alert(data.error || "Não foi possível atualizar a legenda."); return; }
  item.legenda = data.legenda ?? next.trim();
  renderBauGrid(!bauLoadMore?.hidden);
}

async function archiveBauPhoto(item){
  if(!canWrite || !item) return;
  const name = window.prompt(
    "Arquivar esta foto?\n\nEla sai da galeria, mas continua guardada (com data, hora e quem registrou) e pode ser restaurada em \"Arquivadas\".\n\nQuem está arquivando?",
    savedBauResponsavel()
  );
  if(name === null) return;
  const responsavel = name.trim();
  if(!responsavel){ window.alert("Informe quem está arquivando."); return; }
  rememberBauResponsavel(responsavel);
  const {res, data} = await fetchJson(`/api/bau/photos/${encodeURIComponent(item.id)}`, {
    method:"DELETE",
    headers: csrfHeaders({"Content-Type":"application/json"}),
    body: JSON.stringify({responsavel}),
  });
  if(!res.ok){ window.alert(data.error || "Não foi possível arquivar a foto."); return; }
  await loadBau();
}

async function restoreBauPhoto(item){
  if(!canWrite || !item) return;
  if(!window.confirm("Restaurar esta foto para o registro?")) return;
  const {res, data} = await fetchJson(`/api/bau/photos/${encodeURIComponent(item.id)}/restaurar`, {method:"POST", headers: csrfHeaders()});
  if(!res.ok){ window.alert(data.error || "Não foi possível restaurar a foto."); return; }
  await loadBau();
}

bauPhotoInput?.addEventListener("change", () => {
  addBauFiles(bauPhotoInput.files);
  bauPhotoInput.value = "";
});
["dragenter", "dragover"].forEach(name => {
  bauUploadZone?.addEventListener(name, event => { event.preventDefault(); bauUploadZone.classList.add("drag-over"); });
});
bauUploadZone?.addEventListener("dragleave", event => {
  if(!bauUploadZone.contains(event.relatedTarget)) bauUploadZone.classList.remove("drag-over");
});
bauUploadZone?.addEventListener("drop", event => {
  event.preventDefault();
  bauUploadZone.classList.remove("drag-over");
  addBauFiles(event.dataTransfer?.files);
});
bauUploadZone?.addEventListener("keydown", event => {
  if(event.key === "Enter" || event.key === " "){ event.preventDefault(); bauPhotoInput?.click(); }
});
document.addEventListener("paste", event => {
  if(!bauUploadZone || !bauView?.classList.contains("active")) return;
  const files = Array.from(event.clipboardData?.files || []).filter(file => String(file.type || "").toLowerCase().startsWith("image/"));
  if(!files.length) return;
  event.preventDefault();
  addBauFiles(files);
  bauUploadZone.classList.add("paste-success");
  window.setTimeout(() => bauUploadZone.classList.remove("paste-success"), 700);
});
bauSelectionPreview?.addEventListener("click", event => {
  const button = event.target.closest("[data-bau-remove]");
  if(!button) return;
  const [removed] = bauSelected.splice(Number(button.dataset.bauRemove), 1);
  if(removed) URL.revokeObjectURL(removed.previewUrl);
  renderBauSelection();
});
bauUploadBtn?.addEventListener("click", uploadBauSelection);
bauMonthFilter?.addEventListener("change", () => { bauState.month = bauMonthFilter.value; loadBau(); });
bauStatusFilter?.addEventListener("change", () => {
  bauState.archived = bauStatusFilter.value === "1";
  bauState.month = "";
  loadBau();
});
bauLoadMore?.addEventListener("click", () => { bauLoadMore.disabled = true; loadBau({append: true}); });
bauGrid?.addEventListener("click", event => {
  const findItem = id => bauState.items.find(item => item.id === id);
  const open = event.target.closest("[data-bau-open]");
  if(open){ openBauLightbox(findItem(open.dataset.bauOpen)); return; }
  const edit = event.target.closest("[data-bau-edit]");
  if(edit){ editBauCaption(findItem(edit.dataset.bauEdit)); return; }
  const remove = event.target.closest("[data-bau-delete]");
  if(remove){ archiveBauPhoto(findItem(remove.dataset.bauDelete)); return; }
  const restore = event.target.closest("[data-bau-restore]");
  if(restore){ restoreBauPhoto(findItem(restore.dataset.bauRestore)); }
});
bauLightbox?.addEventListener("click", event => { if(event.target === bauLightbox) closeBauLightbox(); });
bauLightboxClose?.addEventListener("click", closeBauLightbox);
document.addEventListener("keydown", event => { if(event.key === "Escape") closeBauLightbox(); });

/* ===== Editar compra/venda lançada ===== */
movTable?.addEventListener("click", event => {
  const button = event.target.closest("[data-editar-mov]");
  if(!button || !canWrite) return;
  startMovEdit(button.dataset.editarMov, button.dataset.movId);
});

/* ===== Remover compra ou venda ===== */
movTable?.addEventListener("click", async event => {
  const button = event.target.closest("[data-remover-compra]");
  if(!button || !canWrite) return;
  const isVenda = button.dataset.removerMov === "venda";
  const nome = isVenda ? "venda" : "compra";
  const description = button.dataset.compraDesc || `esta ${nome}`;
  if(!window.confirm(`Remover esta ${nome}?\n\n${description}\n\nEla será apagada da planilha e deixará de entrar nos totais e no ranking. Essa ação não pode ser desfeita.`)) return;
  button.disabled = true;
  try{
    const {res, data} = await fetchJson(`/api/${isVenda ? "vendas" : "compras"}/${encodeURIComponent(button.dataset.removerCompra)}`, {
      method:"DELETE",
      headers: csrfHeaders()
    });
    if(!res.ok){
      window.alert(data.error || `Não foi possível remover a ${nome}.`);
      button.disabled = false;
      return;
    }
    await Promise.all([loadMovimentacoes(), loadResumo(), loadRelatorio()]);
  }catch(error){
    window.alert(`Falha ao remover a ${nome}: ${error.message}`);
    button.disabled = false;
  }
});

/* ===== Nossos produtos (catálogo cadastrado pelo kokusai) ===== */
const movQuickProducts = document.getElementById("m_quick_products");
const produtosGrid = document.getElementById("produtosGrid");
const produtoForm = document.getElementById("produtoForm");
const produtoFeedback = document.getElementById("produtoFeedback");
const produtoSubmitBtn = document.getElementById("produtoSubmitBtn");
const produtoCancelEditBtn = document.getElementById("produtoCancelEditBtn");
let produtosCatalogo = [];
let produtoEmEdicaoId = null;

// Multiplicador de preço: vai de 0.1x até 4x, de 0.1 em 0.1.
const PRODUTO_MULTIPLICADORES = Array.from({length:40}, (_, index) => Number(((index + 1) / 10).toFixed(1)));

function normalizeMultiplier(value){
  const number = Number(String(value ?? "").replace(",", "."));
  if(!Number.isFinite(number) || number <= 0) return 1;
  return Math.min(4, Math.max(0.1, Math.round(number * 10) / 10));
}

function multiplierLabel(value){
  return `${String(normalizeMultiplier(value)).replace(".", ",")}x`;
}

function multiplierOptionsHtml(selected = 1){
  const current = normalizeMultiplier(selected);
  return PRODUTO_MULTIPLICADORES.map(value => `<option value="${value}"${value === current ? " selected" : ""}>${multiplierLabel(value)}</option>`).join("");
}

function produtoPrecoFinal(item){
  return Math.round(Number(item?.preco || 0) * normalizeMultiplier(item?.multiplicador) * 100) / 100;
}

function produtoPorNome(nome){
  const key = normalizeFamilyFlyerKey(nome);
  return produtosCatalogo.find(item => normalizeFamilyFlyerKey(item.nome) === key) || null;
}

function produtosDisponiveis(){
  return produtosCatalogo.filter(item => item.ativo);
}

const WEAPON_ICONS = {
  pistola:'<svg viewBox="0 0 24 16" aria-hidden="true"><path d="M2 3h18v1.5h2V7h-8.5l-.9 2h-2.2l-.4-2H9.2L7.4 14H3.2l1.6-7H2z"/></svg>',
  rifle:'<svg viewBox="0 0 34 12" aria-hidden="true"><path d="M1 3.5h17V2.5h3v1h12V5.5H21v1.2l-3.2.8-1.1 3.5h-2.9l.9-3h-2.6l-1.9 3H7.1l1.2-3.5H1z"/></svg>',
};

// Ícone pequeno do produto: a foto cadastrada, ou a silhueta de pistola/rifle pela descrição.
function productIconHtml(nome){
  const key = normalizeFamilyFlyerKey(nome);
  const produto = produtosCatalogo.find(item => normalizeFamilyFlyerKey(item.nome) === key);
  if(!produto) return "";
  if(produto.foto_url) return `<span class="product-icon"><img src="${escapeHtml(produto.foto_url)}" alt="" loading="lazy" /></span>`;
  const descricao = normalizeFamilyFlyerKey(produto.descricao || "");
  const tipo = descricao.includes("pistola") ? "pistola" : (descricao.includes("rifle") ? "rifle" : "");
  return tipo ? `<span class="product-icon weapon-${tipo}">${WEAPON_ICONS[tipo]}</span>` : "";
}

function orderItemsHtml(item){
  const itens = Array.isArray(item.itens) ? item.itens : [];
  if(!itens.length) return escapeHtml(item.o_que_pediu || "—");
  return `<span class="order-item-list">${itens.map(entry => `<span class="order-item-line">${productIconHtml(entry.produto)}${escapeHtml(`${entry.quantidade}x ${entry.produto}`)}</span>`).join("")}</span>`;
}

function tempOrderCards(){
  return Array.from(document.querySelectorAll("#e_temp_items [data-temp-order-item]"));
}

function tempItemSlug(nome){
  return normalizeFamilyFlyerKey(nome).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "item";
}

// Produtos escolhidos no pedido (chave normalizada). Só a box desses produtos aparece.
let pedidoProdutosSelecionados = new Set();

function syncOrderProductSelection(){
  const chips = document.getElementById("e_product_chips");
  chips?.querySelectorAll("[data-pick-produto]").forEach(chip => {
    const active = pedidoProdutosSelecionados.has(chip.dataset.pickProduto);
    chip.classList.toggle("active", active);
    chip.setAttribute("aria-pressed", String(active));
  });
  let visible = 0;
  tempOrderCards().forEach(card => {
    const selected = pedidoProdutosSelecionados.has(normalizeFamilyFlyerKey(card.dataset.tempOrderItem));
    card.hidden = !selected;
    if(selected) visible += 1;
  });
  const empty = document.getElementById("e_temp_empty");
  if(empty) empty.hidden = visible > 0 || !tempOrderCards().length;
}

function toggleOrderProduct(key, forceOn = null){
  const willSelect = forceOn === null ? !pedidoProdutosSelecionados.has(key) : Boolean(forceOn);
  const card = tempOrderCards().find(item => normalizeFamilyFlyerKey(item.dataset.tempOrderItem) === key);
  if(willSelect){
    pedidoProdutosSelecionados.add(key);
  }else{
    pedidoProdutosSelecionados.delete(key);
    // Tirar o produto do pedido zera a quantidade para ele não ir junto ao salvar.
    const qty = card?.querySelector("[data-temp-qty]");
    if(qty) qty.value = "";
  }
  syncOrderProductSelection();
  updatePreviewEncomenda();
  if(willSelect && forceOn === null) card?.querySelector("[data-temp-qty]")?.focus();
}

// Monta os chips de produto e uma box por produto (escondida até o produto ser escolhido),
// já com o preço do catálogo. extraNames: itens de uma encomenda em edição; os que não estão
// mais no catálogo ganham chip e box próprios.
function renderTempOrderItems(extraNames = [], {keepTyped = true} = {}){
  const box = document.getElementById("e_temp_items");
  const chips = document.getElementById("e_product_chips");
  if(!box) return;
  if(!keepTyped) pedidoProdutosSelecionados = new Set(extraNames.map(nome => normalizeFamilyFlyerKey(nome)));
  const typed = keepTyped ? new Map(tempOrderCards().map(card => [
    normalizeFamilyFlyerKey(card.dataset.tempOrderItem),
    {
      quantidade:card.querySelector("[data-temp-qty]")?.value || "",
      valor:card.querySelector("[data-temp-val]")?.value || "",
      multiplicador:card.querySelector("[data-temp-mult]")?.value || "",
    },
  ])) : new Map();
  const entries = produtosDisponiveis().map(item => ({
    nome:item.nome, preco:item.preco, multiplicador:item.multiplicador, soAlianca:Boolean(item.so_alianca), catalogo:true,
  }));
  extraNames.forEach(nome => {
    if(!entries.some(entry => normalizeFamilyFlyerKey(entry.nome) === normalizeFamilyFlyerKey(nome))){
      entries.push({nome, preco:"", multiplicador:1, soAlianca:false, catalogo:false});
    }
  });
  if(!entries.length){
    if(chips) chips.innerHTML = "";
    box.innerHTML = '<div class="family-empty">Nenhum produto disponível. Cadastre os produtos na aba Produtos.</div>';
    updatePreviewEncomenda();
    return;
  }
  if(chips){
    chips.innerHTML = entries.map(({nome, preco, multiplicador, soAlianca, catalogo}) => {
      const hasBase = catalogo && Number(preco) > 0;
      const price = hasBase ? ` <small>${escapeHtml(currency(produtoPrecoFinal({preco, multiplicador})))}</small>` : "";
      const tag = catalogo ? "" : ' <small class="order-item-note">fora do catálogo</small>';
      return `<button type="button" class="quick-product-btn order-product-chip${soAlianca ? " alliance-only" : ""}" data-pick-produto="${escapeHtml(normalizeFamilyFlyerKey(nome))}" aria-pressed="false">${productIconHtml(nome)}${escapeHtml(nome)}${price}${tag}</button>`;
    }).join("");
  }
  box.innerHTML = '<div class="family-empty order-pick-empty" id="e_temp_empty">Nenhum produto escolhido. Clique nos produtos acima para montar o pedido.</div>' + entries.map(({nome, preco, multiplicador, soAlianca, catalogo}) => {
    const slug = tempItemSlug(nome);
    const note = catalogo ? "" : ' <small class="order-item-note">fora do catálogo</small>';
    const alliance = soAlianca ? ' <small class="alliance-only-badge">Só aliança</small>' : "";
    const hasBase = catalogo && Number(preco) > 0;
    const price = hasBase ? String(produtoPrecoFinal({preco, multiplicador})) : "";
    const multiplierField = hasBase
      ? `<label for="e_temp_${slug}_mult">Multiplicador
          <select id="e_temp_${slug}_mult" data-temp-mult>${multiplierOptionsHtml(multiplicador)}</select>
        </label>`
      : "";
    return `<div class="order-item-card${soAlianca ? " alliance-only" : ""}" data-temp-order-item="${escapeHtml(nome)}" data-temp-base="${hasBase ? escapeHtml(String(preco)) : ""}">
      <div class="order-item-title">
        <strong>${productIconHtml(nome)}${escapeHtml(nome)}${note}${alliance}</strong>
        <span class="order-item-title-side">
          <span data-temp-subtotal>R$ 0,00</span>
          <button type="button" class="order-item-remove" data-temp-remove title="Tirar do pedido" aria-label="Tirar ${escapeHtml(nome)} do pedido">✕</button>
        </span>
      </div>
      <div class="order-item-fields${hasBase ? " with-multiplier" : ""}">
        <label for="e_temp_${slug}_quantidade">Quantidade
          <input id="e_temp_${slug}_quantidade" data-temp-qty type="number" min="0" step="1" placeholder="0" />
        </label>
        ${multiplierField}
        <label for="e_temp_${slug}_valor">Valor unitário
          <input id="e_temp_${slug}_valor" data-temp-val type="number" min="0" step="0.01" placeholder="0,00" value="${escapeHtml(price)}" />
        </label>
      </div>
      ${hasBase ? `<small class="order-item-base">Preço base ${escapeHtml(currency(preco))}</small>` : ""}
    </div>`;
  }).join("");
  tempOrderCards().forEach(card => {
    const old = typed.get(normalizeFamilyFlyerKey(card.dataset.tempOrderItem));
    if(!old) return;
    card.querySelector("[data-temp-qty]").value = old.quantidade;
    const multSelect = card.querySelector("[data-temp-mult]");
    if(multSelect && old.multiplicador !== "") multSelect.value = String(normalizeMultiplier(old.multiplicador));
    if(old.valor !== "") card.querySelector("[data-temp-val]").value = old.valor;
  });
  syncOrderProductSelection();
  updatePreviewEncomenda();
}

document.getElementById("e_product_chips")?.addEventListener("click", event => {
  const chip = event.target.closest("[data-pick-produto]");
  if(chip) toggleOrderProduct(chip.dataset.pickProduto);
});
document.getElementById("e_temp_items")?.addEventListener("click", event => {
  const remove = event.target.closest("[data-temp-remove]");
  if(!remove) return;
  const card = remove.closest("[data-temp-order-item]");
  if(card) toggleOrderProduct(normalizeFamilyFlyerKey(card.dataset.tempOrderItem), false);
});

document.getElementById("e_temp_items")?.addEventListener("input", updatePreviewEncomenda);
// Trocar o multiplicador recalcula o valor unitário sozinho (preço base × multiplicador).
document.getElementById("e_temp_items")?.addEventListener("change", event => {
  const select = event.target.closest("[data-temp-mult]");
  if(!select) return;
  const card = select.closest("[data-temp-order-item]");
  const base = Number(card?.dataset.tempBase || 0);
  const valor = card?.querySelector("[data-temp-val]");
  if(!valor || !(base > 0)) return;
  valor.value = String(Math.round(base * normalizeMultiplier(select.value) * 100) / 100);
  updatePreviewEncomenda();
});

function renderVendaQuickProducts(){
  if(!movQuickProducts) return;
  const items = produtosDisponiveis();
  movQuickProducts.innerHTML = items.map(item => `<button type="button" class="quick-product-btn order-product-chip${item.so_alianca ? " alliance-only" : ""}" aria-pressed="false" data-quick-produto="${escapeHtml(item.id)}">${productIconHtml(item.nome)}${escapeHtml(item.nome)}${Number(item.preco) > 0 ? ` <small>${escapeHtml(currency(produtoPrecoFinal(item)))}</small>` : ""}</button>`).join("");
  syncMovQuickProductsVisibility();
  syncMovItemsUi();
  renderMovProdutosDatalist();
}

function renderProdutos(){
  if(!produtosGrid) return;
  setText("produtosTotal", integer(produtosCatalogo.length));
  setText("produtosAtivos", integer(produtosDisponiveis().length));
  if(!produtosCatalogo.length){
    produtosGrid.innerHTML = '<div class="family-empty">Nenhum produto cadastrado nesta season.</div>';
    return;
  }
  produtosGrid.innerHTML = produtosCatalogo.map(item => {
    const photo = item.foto_url
      ? `<div class="family-flyer product-photo"><img src="${escapeHtml(item.foto_url)}" alt="Foto de ${escapeHtml(item.nome)}" loading="lazy" /></div>`
      : "";
    return `<article class="family-card ${item.ativo ? "open" : "closed"}">
      <div class="family-card-content">
        ${photo}
        <div class="family-card-top product-card-top">
          <div><h4>${escapeHtml(item.nome)}</h4></div>
          <div class="family-card-controls">
            <span class="market-status ${item.ativo ? "open" : "closed"}">${item.ativo ? "Disponível" : "Indisponível"}</span>
            ${canWrite ? `<button type="button" class="family-quick-edit" data-editar-produto="${escapeHtml(item.id)}">Editar</button>` : ""}
            ${canWrite ? `<button type="button" class="family-quick-delete" data-apagar-produto="${escapeHtml(item.id)}">Remover</button>` : ""}
          </div>
        </div>
        ${item.so_alianca ? '<span class="alliance-only-badge">Só aliança</span>' : ""}
        <div class="product-price-grid">
          <div class="family-responsible-card"><span>Preço base</span><strong>${Number(item.preco) > 0 ? escapeHtml(currency(item.preco)) : "A definir"}</strong></div>
          <div class="family-responsible-card"><span>Multiplicador</span><strong>${escapeHtml(multiplierLabel(item.multiplicador))}</strong></div>
          <div class="family-responsible-card"><span>Valor de venda</span><strong>${Number(item.preco) > 0 ? escapeHtml(currency(produtoPrecoFinal(item))) : "A definir"}</strong></div>
        </div>
        ${item.descricao ? `<p class="family-note">${escapeHtml(item.descricao)}</p>` : ""}
        ${canWrite && item.foto_url ? `<div class="family-actions"><button type="button" class="family-flyer-delete-btn" data-remover-foto-produto="${escapeHtml(item.id)}">Remover foto</button></div>` : ""}
      </div>
    </article>`;
  }).join("");
}

async function loadProdutos(){
  try{
    const {res, data} = await fetchJson("/api/produtos");
    if(res.ok){
      produtosCatalogo = Array.isArray(data.items) ? data.items : [];
    }else if(produtosGrid){
      produtosGrid.innerHTML = `<div class="family-empty">${escapeHtml(data.error || "Erro ao carregar produtos.")}</div>`;
    }
  }catch(error){
    if(produtosGrid) produtosGrid.innerHTML = `<div class="family-empty">Falha ao carregar produtos: ${escapeHtml(error.message)}</div>`;
  }
  renderProdutos();
  renderVendaQuickProducts();
  renderTempOrderItems();
  renderEncomendas();
}

movQuickProducts?.addEventListener("click", event => {
  const button = event.target.closest("[data-quick-produto]");
  if(!button) return;
  const item = produtosCatalogo.find(produto => produto.id === button.dataset.quickProduto);
  if(!item) return;
  if(findMovItemCard(item.nome)) removeMovItem(item.nome);
  else addMovItem(item.nome);
});

function updateProdutoPrecoFinal(){
  const hint = document.getElementById("p_preco_final");
  if(!hint) return;
  const preco = Number(inputValue("p_preco") || 0);
  const multiplicador = normalizeMultiplier(inputValue("p_multiplicador") || 1);
  hint.textContent = preco > 0
    ? `Valor de venda: ${currency(produtoPrecoFinal({preco, multiplicador}))} (${currency(preco)} × ${multiplierLabel(multiplicador)})`
    : "Valor de venda: preço × multiplicador.";
}

function fillProdutoMultiplierSelect(value){
  const select = document.getElementById("p_multiplicador");
  if(select) select.innerHTML = multiplierOptionsHtml(value);
  updateProdutoPrecoFinal();
}

fillProdutoMultiplierSelect(1);
document.getElementById("p_preco")?.addEventListener("input", updateProdutoPrecoFinal);
document.getElementById("p_multiplicador")?.addEventListener("change", updateProdutoPrecoFinal);

function resetProdutoForm(){
  produtoEmEdicaoId = null;
  produtoForm?.reset();
  fillProdutoMultiplierSelect(1);
  const ativo = document.getElementById("p_ativo");
  if(ativo) ativo.checked = true;
  if(produtoSubmitBtn) produtoSubmitBtn.textContent = "Adicionar produto";
  if(produtoCancelEditBtn) produtoCancelEditBtn.hidden = true;
  setText("produtoFormKicker", "Novo produto");
  setText("produtoFormTitle", "Adicionar produto");
}

function iniciarEdicaoProduto(id){
  const item = produtosCatalogo.find(produto => produto.id === id);
  if(!item || !produtoForm) return;
  produtoEmEdicaoId = id;
  document.getElementById("p_nome").value = item.nome || "";
  document.getElementById("p_preco").value = Number(item.preco) > 0 ? item.preco : "";
  fillProdutoMultiplierSelect(item.multiplicador);
  const soAlianca = document.getElementById("p_so_alianca");
  if(soAlianca) soAlianca.checked = Boolean(item.so_alianca);
  document.getElementById("p_descricao").value = item.descricao || "";
  document.getElementById("p_ativo").checked = Boolean(item.ativo);
  document.getElementById("p_foto").value = "";
  if(produtoSubmitBtn) produtoSubmitBtn.textContent = "Salvar alterações";
  if(produtoCancelEditBtn) produtoCancelEditBtn.hidden = false;
  setText("produtoFormKicker", "Editar produto");
  setText("produtoFormTitle", item.nome);
  setFeedback(produtoFeedback, "Edite os campos e clique em Salvar alterações. Escolha uma foto só se quiser trocar.");
  setDisclosurePanelOpen("produtoEntryPanel", true, true);
}

produtoCancelEditBtn?.addEventListener("click", () => {
  resetProdutoForm();
  setFeedback(produtoFeedback, "Edição cancelada.");
});

produtoForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    nome:inputValue("p_nome").trim(),
    preco:inputValue("p_preco").trim(),
    multiplicador:inputValue("p_multiplicador") || "1",
    so_alianca:Boolean(document.getElementById("p_so_alianca")?.checked),
    descricao:inputValue("p_descricao").trim(),
    ativo:Boolean(document.getElementById("p_ativo")?.checked),
  };
  const file = document.getElementById("p_foto")?.files?.[0] || null;
  const editing = produtoEmEdicaoId;
  try{
    setFeedback(produtoFeedback, "Salvando produto...");
    const {res, data} = await fetchJson(editing ? `/api/produtos/${encodeURIComponent(editing)}` : "/api/produtos", {
      method:editing ? "PUT" : "POST",
      headers:csrfHeaders({"Content-Type":"application/json"}),
      body:JSON.stringify(payload),
    });
    if(!res.ok){
      setFeedback(produtoFeedback, data.error || `Erro ${res.status} ao salvar produto.`, true);
      return;
    }
    let message = data.message || "Produto salvo.";
    if(file){
      setFeedback(produtoFeedback, "Enviando foto...");
      const body = new FormData();
      body.append("foto", file);
      const upload = await fetchJson(`/api/produtos/${encodeURIComponent(data.id || editing)}/foto`, {
        method:"POST",
        headers:csrfHeaders(),
        body,
      });
      if(!upload.res.ok){
        resetProdutoForm();
        await loadProdutos();
        setFeedback(produtoFeedback, `Produto salvo, mas a foto não foi enviada: ${upload.data.error || upload.res.status}`, true);
        return;
      }
      message += " Foto salva.";
    }
    resetProdutoForm();
    await loadProdutos();
    setFeedback(produtoFeedback, message);
  }catch(error){
    setFeedback(produtoFeedback, `Falha ao salvar produto: ${error.message}`, true);
  }
});

produtosGrid?.addEventListener("click", async event => {
  const editButton = event.target.closest("[data-editar-produto]");
  if(editButton){
    iniciarEdicaoProduto(editButton.dataset.editarProduto);
    return;
  }
  const photoButton = event.target.closest("[data-remover-foto-produto]");
  const deleteButton = event.target.closest("[data-apagar-produto]");
  const button = photoButton || deleteButton;
  if(!button) return;
  const id = photoButton ? photoButton.dataset.removerFotoProduto : deleteButton.dataset.apagarProduto;
  const item = produtosCatalogo.find(produto => produto.id === id);
  if(!item) return;
  const question = photoButton
    ? `Remover a foto de ${item.nome}?`
    : `Remover ${item.nome} do catálogo? Vendas e encomendas já registradas continuam iguais.`;
  if(!window.confirm(question)) return;
  try{
    button.disabled = true;
    const {res, data} = await fetchJson(photoButton ? `/api/produtos/${encodeURIComponent(id)}/foto` : `/api/produtos/${encodeURIComponent(id)}`, {
      method:"DELETE",
      headers:csrfHeaders(),
    });
    setFeedback(produtoFeedback, data.message || data.error || "", !res.ok);
    if(res.ok){
      if(produtoEmEdicaoId === id && deleteButton) resetProdutoForm();
      await loadProdutos();
    }else{
      button.disabled = false;
    }
  }catch(error){
    window.alert(`Falha ao remover: ${error.message}`);
    button.disabled = false;
  }
});

/* ===== Nova season (somente kokusai) ===== */
const seasonResetForm = document.getElementById("seasonResetForm");
const seasonResetBtn = document.getElementById("seasonResetBtn");
const seasonResetFeedback = document.getElementById("seasonResetFeedback");
const seasonConfirmInput = document.getElementById("season_confirmacao");

function seasonResetCheckboxes(){
  return Array.from(seasonResetForm?.querySelectorAll("[data-season-key]") || []);
}
const seasonResetInitial = new Map(seasonResetCheckboxes().map(input => [input.id, input.checked]));

function syncSeasonResetButton(){
  if(!seasonResetBtn) return;
  const anyChecked = seasonResetCheckboxes().some(input => input.checked);
  seasonResetBtn.disabled = !anyChecked || String(seasonConfirmInput?.value || "").trim().toUpperCase() !== "NOVA SEASON";
}

seasonResetForm?.addEventListener("input", syncSeasonResetButton);
seasonResetForm?.addEventListener("change", syncSeasonResetButton);
seasonResetForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  syncSeasonResetButton();
  if(seasonResetBtn?.disabled) return;
  const payload = {confirmacao:String(seasonConfirmInput?.value || "").trim()};
  const labels = [];
  seasonResetCheckboxes().forEach(input => {
    payload[input.dataset.seasonKey] = input.checked;
    if(input.checked) labels.push(input.closest("label")?.textContent.trim() || input.dataset.seasonKey);
  });
  if(!window.confirm(`Zerar agora para a nova season?\n\nVai ser zerado:\n- ${labels.join("\n- ")}\n\nOs usuários continuam. Fica um backup antes de apagar.`)) return;
  try{
    seasonResetBtn.disabled = true;
    setFeedback(seasonResetFeedback, "Preparando a nova season...");
    const {res, data} = await fetchJson("/api/nova-season", {
      method:"POST",
      headers:csrfHeaders({"Content-Type":"application/json"}),
      body:JSON.stringify(payload),
    });
    setFeedback(seasonResetFeedback, data.message || data.error || `Erro ${res.status}.`, !res.ok);
    if(res.ok){
      seasonResetForm.reset();
      seasonResetCheckboxes().forEach(input => { input.checked = seasonResetInitial.get(input.id); });
      await loadAll();
    }
  }catch(error){
    setFeedback(seasonResetFeedback, `Falha ao iniciar a nova season: ${error.message}`, true);
  }finally{
    syncSeasonResetButton();
  }
});

/* ===== Gerenciar membros das metas (somente administrador) ===== */
const memberAddForm = document.getElementById("memberAddForm");
const memberAdminList = document.getElementById("memberAdminList");
const memberAdminFeedback = document.getElementById("memberAdminFeedback");
const memberSecretBox = document.getElementById("memberSecret");
let metaMembersCache = [];

function showMemberSecret(message, password){
  if(!memberSecretBox) return;
  document.getElementById("memberSecretText").textContent = message;
  document.getElementById("memberSecretCode").textContent = password;
  memberSecretBox.hidden = false;
}

function hideMemberSecret(){
  if(!memberSecretBox) return;
  memberSecretBox.hidden = true;
  document.getElementById("memberSecretCode").textContent = "";
}

function renderMetaMembers(){
  if(!memberAdminList) return;
  const active = metaMembersCache.filter(member => member.active);
  const removed = metaMembersCache.filter(member => !member.active);
  const row = (member, actions) => `
    <div class="meta-member-row${member.active ? "" : " is-removed"}">
      <span class="meta-room-avatar">${member.avatar ? personAvatarImg(member.avatar, "") : escapeHtml(String(member.display_name || "?").slice(0, 1).toUpperCase())}</span>
      <div class="meta-member-info">
        <strong>${escapeHtml(member.display_name)}</strong>
        <small>@${escapeHtml(member.username)}${member.apelido ? ` · ${escapeHtml(member.apelido)}` : ""}</small>
      </div>
      <div class="meta-member-actions">${actions}</div>
    </div>`;
  const activeRows = active.length
    ? active.map(member => row(member, `
        <button type="button" class="ghost-btn" data-member-reset="${escapeHtml(member.id)}">Nova senha</button>
        <button type="button" class="danger-btn" data-member-remove="${escapeHtml(member.id)}">Remover</button>`)).join("")
    : `<div class="meta-empty-state">Nenhum membro ativo.</div>`;
  const removedRows = removed.length
    ? `<p class="meta-members-subtitle">Removidos (${removed.length})</p>` + removed.map(member => row(member, `
        <button type="button" class="ghost-btn" data-member-reactivate="${escapeHtml(member.id)}">Reativar</button>`)).join("")
    : "";
  memberAdminList.innerHTML = `<p class="meta-members-subtitle">Ativos (${active.length})</p>${activeRows}${removedRows}`;
}

async function loadMetaMembers(){
  if(!memberAdminList) return;
  try{
    const {res, data} = await fetchJson("/api/meta-members");
    if(!res.ok){
      memberAdminList.textContent = data.error || "Não foi possível carregar os membros.";
      return;
    }
    metaMembersCache = Array.isArray(data.members) ? data.members : [];
    renderMetaMembers();
  }catch(error){
    memberAdminList.textContent = `Falha ao carregar os membros: ${error.message}`;
  }
}

async function memberRequest(url, method, body){
  const {res, data} = await fetchJson(url, {
    method,
    headers:csrfHeaders(body ? {"Content-Type":"application/json"} : {}),
    body:body ? JSON.stringify(body) : undefined,
  });
  return {res, data};
}

async function afterMemberChange(){
  await Promise.all([loadMetaMembers(), loadMetas()]);
}

memberAddForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const submit = document.getElementById("mm_submit");
  const payload = {
    username:inputValue("mm_username").trim().toLowerCase(),
    display_name:inputValue("mm_display_name").trim(),
    password:document.getElementById("mm_password")?.value || "",
  };
  hideMemberSecret();
  setFeedback(memberAdminFeedback, "Adicionando...");
  if(submit) submit.disabled = true;
  try{
    const {res, data} = await memberRequest("/api/meta-members", "POST", payload);
    setFeedback(memberAdminFeedback, data.message || data.error || (res.ok ? "Membro adicionado." : "Erro ao adicionar."), !res.ok);
    if(res.ok){
      memberAddForm.reset();
      if(data.senha_provisoria) showMemberSecret(`Senha provisória de ${data.member.display_name} (usuário ${data.member.username}):`, data.senha_provisoria);
      await afterMemberChange();
    }
  }catch(error){
    setFeedback(memberAdminFeedback, `Falha ao adicionar: ${error.message}`, true);
  }finally{
    if(submit) submit.disabled = false;
  }
});

memberAdminList?.addEventListener("click", async event => {
  const button = event.target.closest("[data-member-remove], [data-member-reactivate], [data-member-reset]");
  if(!button) return;
  const id = button.dataset.memberRemove || button.dataset.memberReactivate || button.dataset.memberReset;
  const member = metaMembersCache.find(item => item.id === id);
  if(!member) return;

  let url, method, question = "";
  if(button.dataset.memberRemove){
    url = `/api/meta-members/${encodeURIComponent(id)}`; method = "DELETE";
    question = `Remover ${member.display_name} das metas?\n\nO acesso dessa pessoa é bloqueado na hora e as sessões abertas caem. O histórico e as fotos continuam guardados e dá para reativar depois.`;
  }else if(button.dataset.memberReactivate){
    url = `/api/meta-members/${encodeURIComponent(id)}/reativar`; method = "POST";
  }else{
    url = `/api/meta-members/${encodeURIComponent(id)}/redefinir-senha`; method = "POST";
    question = `Gerar uma nova senha provisória para ${member.display_name}?\n\nA senha atual deixa de valer e os aparelhos dessa pessoa são desconectados.`;
  }
  if(question && !window.confirm(question)) return;

  hideMemberSecret();
  button.disabled = true;
  try{
    const {res, data} = await memberRequest(url, method);
    setFeedback(memberAdminFeedback, data.message || data.error || (res.ok ? "Feito." : "Não foi possível concluir."), !res.ok);
    if(res.ok){
      if(data.senha_provisoria) showMemberSecret(`Nova senha provisória de ${member.display_name} (usuário ${member.username}):`, data.senha_provisoria);
      await afterMemberChange();
    }else{
      button.disabled = false;
    }
  }catch(error){
    setFeedback(memberAdminFeedback, `Falha: ${error.message}`, true);
    button.disabled = false;
  }
});

document.getElementById("memberSecretClose")?.addEventListener("click", hideMemberSecret);
document.getElementById("memberSecretCopy")?.addEventListener("click", async () => {
  const code = document.getElementById("memberSecretCode")?.textContent || "";
  try{
    await navigator.clipboard.writeText(code);
    setFeedback(memberAdminFeedback, "Senha copiada.");
  }catch{
    setFeedback(memberAdminFeedback, "Não foi possível copiar automaticamente. Selecione a senha e copie manualmente.", true);
  }
});

/* ===== Fotos de perfil das pessoas (aparecem ao lado do nome em todo o painel) ===== */
const pessoasPorNome = new Map();

function personKey(value){
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/^@/, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function loadPessoas(){
  try{
    const {res, data} = await fetchJson("/api/pessoas");
    if(!res.ok || !Array.isArray(data.pessoas)) return;
    pessoasPorNome.clear();
    data.pessoas.forEach(pessoa => {
      if(!pessoa.avatar) return;
      [pessoa.display_name, pessoa.apelido, pessoa.username].forEach(name => {
        const key = personKey(name);
        if(key && !pessoasPorNome.has(key)) pessoasPorNome.set(key, pessoa);
      });
    });
  }catch{
    /* sem fotos: os nomes aparecem como texto normal */
  }
}

function personAvatarImg(url, className = "person-avatar"){
  return url ? `<img class="${className}" src="${escapeHtml(url)}" alt="" loading="lazy" decoding="async" />` : "";
}

// Nome com a foto da pessoa, quando o texto bate com o nome, apelido ou usuário de um membro.
function personHtml(name){
  const text = String(name ?? "").trim();
  const pessoa = text ? pessoasPorNome.get(personKey(text)) : null;
  if(!pessoa) return escapeHtml(text || "—");
  return `<span class="person-chip">${personAvatarImg(pessoa.avatar)}<span>${escapeHtml(text)}</span></span>`;
}

async function loadAll(){
  if(refreshBtn){
    refreshBtn.disabled = true;
    refreshBtn.textContent = "Atualizando...";
  }
  try{
    await loadPessoas();
    await Promise.all([loadResumo(), loadMovimentacoes(), loadEncomendas(), loadRelatorio(), loadReunioes(), loadFamilias(), loadMetas(), loadBau(), loadProdutos(), loadReceitas(), loadMetaMembers()]);
    updateLastSync();
  }finally{
    if(refreshBtn){
      refreshBtn.disabled = false;
      refreshBtn.textContent = "Atualizar";
    }
  }
}

refreshBtn?.addEventListener("click", loadAll);
initializeDisclosurePanels();
updatePreviewMov();
updatePreviewEncomenda();
if(relatorioMes && !relatorioMes.value){
  const now = new Date();
  relatorioMes.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}
resetFamiliaForm();
resetReceitaForm();
renderCraftInputs();
renderRecipes();
renderCraft();
// A tela de inicialização (nekutai.js) espera esta primeira carga para liberar o painel.
window.kokusaiFirstLoad = loadAll();
