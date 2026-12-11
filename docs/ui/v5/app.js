// BrewLog v2 prototype interactions. Demo data only - not the product implementation.
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  // ---------- Hash router ----------
  const screens = $$(".screen");

  function routeId() {
    return location.hash.replace(/^#/, "") || "home";
  }

  function show() {
    const id = routeId();
    const target =
      document.getElementById(`screen-${id}`) || document.getElementById("screen-home");
    screens.forEach((screen) => {
      screen.hidden = screen !== target;
    });
    $$(".bottom-nav a").forEach((link) => {
      if (link.dataset.nav === id) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
    document.title = `${target.dataset.title || "BrewLog"} · BrewLog`;
    const app = document.querySelector(".app");
    if (app) {
      app.classList.toggle(
        "focus-mode",
        ["quick-log", "tasting-form", "recipe-form", "bean-form"].includes(id),
      );
    }
    const heading = target.querySelector("h1");
    if (heading) heading.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", show);
  show();

  // ---------- Segmented controls ----------
  $$(".segmented").forEach((group) => {
    group.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      $$("button", group).forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    });
  });

  // ---------- Flavor picker ----------
  const CATEGORY_LABELS = {
    fruity: "과일",
    floral: "꽃",
    sweet: "단맛",
    nutty: "견과·코코아",
    spices: "향신료",
    roasted: "로스티드",
    green: "그린·베지터블",
    sour: "시큼·발효",
    other: "기타",
  };

  const flavorCards = $$(".flavor-card");
  const flavorSummary = $("#flavor-summary");

  function flavorLabel(card, input) {
    return input.closest("label").textContent.trim();
  }

  function updateFlavorCard(card) {
    const boxes = $$('input[type="checkbox"]', card);
    const count = $(".flavor-count", card);
    if (count) count.textContent = `선택 ${boxes.filter((b) => b.checked).length}`;
  }

  const flavorOrder = [];

  function collectFlavorSelection() {
    const selected = [];
    flavorCards.forEach((card) => {
      $$('input[type="checkbox"]:checked', card).forEach((input) => {
        selected.push({
          card,
          input,
          key: `${card.dataset.category}:${flavorLabel(card, input)}`,
        });
      });
    });
    const keys = selected.map((item) => item.key);
    for (let i = flavorOrder.length - 1; i >= 0; i -= 1) {
      if (!keys.includes(flavorOrder[i])) flavorOrder.splice(i, 1);
    }
    keys.forEach((key) => {
      if (!flavorOrder.includes(key)) flavorOrder.push(key);
    });
    return new Map(selected.map((item) => [item.key, item]));
  }

  function renderFlavorSummary() {
    if (!flavorSummary) return;
    const selected = collectFlavorSelection();

    flavorSummary.replaceChildren();
    flavorOrder.forEach((key, index) => {
      const { card, input } = selected.get(key);
      const category = card.dataset.category;
      const labelText = `${CATEGORY_LABELS[category] || category} · ${flavorLabel(card, input)}`;

      const chip = document.createElement("span");
      chip.className = "chip chip--selected";

      const text = document.createElement("span");
      text.textContent = labelText;

      const up = document.createElement("button");
      up.type = "button";
      up.className = "chip-btn";
      up.textContent = "↑";
      up.disabled = index === 0;
      up.setAttribute("aria-label", `${labelText} 위로 이동`);
      up.addEventListener("click", () => {
        [flavorOrder[index - 1], flavorOrder[index]] = [flavorOrder[index], flavorOrder[index - 1]];
        renderFlavorSummary();
      });

      const down = document.createElement("button");
      down.type = "button";
      down.className = "chip-btn";
      down.textContent = "↓";
      down.disabled = index === flavorOrder.length - 1;
      down.setAttribute("aria-label", `${labelText} 아래로 이동`);
      down.addEventListener("click", () => {
        [flavorOrder[index + 1], flavorOrder[index]] = [flavorOrder[index], flavorOrder[index + 1]];
        renderFlavorSummary();
      });

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "chip-btn";
      remove.textContent = "✕";
      remove.setAttribute("aria-label", `${labelText} 선택 해제`);
      remove.addEventListener("click", () => {
        input.checked = false;
        updateFlavorCard(card);
        renderFlavorSummary();
      });

      chip.append(text, up, down, remove);
      flavorSummary.append(chip);
    });

    if (!flavorSummary.children.length) {
      const empty = document.createElement("p");
      empty.className = "small muted";
      empty.textContent = "선택한 향미가 없어요.";
      flavorSummary.append(empty);
    }
  }

  flavorCards.forEach((card) => {
    $$('input[type="checkbox"]', card).forEach((input) => {
      input.addEventListener("change", () => {
        updateFlavorCard(card);
        renderFlavorSummary();
      });
    });
    updateFlavorCard(card);
  });
  renderFlavorSummary();

  const flavorClear = $("#flavor-clear");
  if (flavorClear) {
    flavorClear.addEventListener("click", () => {
      flavorCards.forEach((card) => {
        $$('input[type="checkbox"]', card).forEach((input) => {
          input.checked = false;
        });
        updateFlavorCard(card);
      });
      renderFlavorSummary();
    });
  }

  // ---------- Rating sliders ----------
  $$(".rating input[type='range']").forEach((input) => {
    const output = input.parentElement.querySelector("output");
    if (!output) return;
    const sync = () => {
      output.value = input.value;
    };
    input.addEventListener("input", sync);
    sync();
  });

  // ---------- Quick log: one-variable iteration ----------
  const parentLog = $("#log-parent");
  const snapshotBody = $("#inherit-snapshot tbody");
  const changedVariable = $("#log-changed");
  const changedField = $("#changed-field");
  const changedLabel = $("#changed-label");

  const PARENT_LOGS = {
    "log-1201": { recipe: "Hoffmann V60", dose: "30 g", water: "500 g", ratio: "1:16.7", temp: "100°C", grind: "22 clicks", waterBrand: "평창수" },
    "log-1198": { recipe: "4:6 Kasuya", dose: "20 g", water: "300 g", ratio: "1:15", temp: "92°C", grind: "중간-굵게", waterBrand: "삼다수" },
  };

  function renderSnapshot() {
    if (!snapshotBody) return;
    const data = PARENT_LOGS[parentLog.value];
    snapshotBody.replaceChildren();
    if (!data) {
      const row = document.createElement("tr");
      row.innerHTML = "<th>상속값</th><td colspan=\"2\">기준 기록을 고르면 여기에 표시돼요.</td>";
      snapshotBody.append(row);
      return;
    }
    Object.entries(data).forEach(([key, value]) => {
      const row = document.createElement("tr");
      const names = { recipe: "레시피", dose: "dose", water: "물", ratio: "비율", temp: "수온", grind: "분쇄", waterBrand: "물 브랜드" };
      row.innerHTML = `<th>${names[key] || key}</th><td colspan="2">${value}</td>`;
      snapshotBody.append(row);
    });
  }

  if (parentLog) {
    parentLog.addEventListener("change", renderSnapshot);
    renderSnapshot();
  }

  if (changedVariable) {
    changedVariable.addEventListener("change", () => {
      const isNone = changedVariable.value === "none";
      changedField.hidden = isNone;
      if (!isNone) {
        changedLabel.textContent = `${changedVariable.options[changedVariable.selectedIndex].text} 새 값`;
      }
    });
  }

  // ---------- Quick log: planned vs actual ----------
  const recipeSelect = $("#log-recipe");
  const plannedRows = $$("#planned-actual tbody tr");
  const RECIPE_VALUES = {
    "rcp-hoffmann": { dose: "30 g", water: "500 g", temp: "100°C" },
    "rcp-46": { dose: "20 g", water: "300 g", temp: "92°C" },
  };

  if (recipeSelect) {
    recipeSelect.addEventListener("change", () => {
      const values = RECIPE_VALUES[recipeSelect.value];
      plannedRows.forEach((row, index) => {
        if (!values) return;
        const planned = row.querySelector(".planned");
        if (planned) planned.textContent = Object.values(values)[index] || "—";
      });
    });
  }

  // ---------- Quick log: iced input ----------
  const icedToggle = document.getElementById("ql-iced");
  const icedField = document.getElementById("ql-ice-field");
  if (icedToggle && icedField) {
    icedToggle.addEventListener("change", () => {
      icedField.hidden = !icedToggle.checked;
    });
  }

  // ---------- Timer (deadline based) ----------
  const timerDisplay = $("#timer-display");
  const timerStep = $("#timer-step");
  const timerStart = $("#timer-start");
  const timerReset = $("#timer-reset");
  const timerNext = $("#timer-next");
  const timerAnnounce = $("#timer-announce");

  const STEPS = [
    { title: "블룸", seconds: 45, water: "60 g" },
    { title: "1차 푸어", seconds: 45, water: "150 g" },
    { title: "2차 푸어", seconds: 45, water: "250 g" },
    { title: "3차 푸어", seconds: 45, water: "350 g" },
    { title: "드로다운", seconds: 45, water: "500 g" },
  ];

  let stepIndex = 0;
  let deadline = 0;
  let remainingMs = STEPS[0].seconds * 1000;
  let running = false;
  let tickId = null;

  function format(ms) {
    const total = Math.ceil(ms / 1000);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function renderTimer() {
    if (!timerDisplay) return;
    const left = running ? Math.max(0, deadline - Date.now()) : remainingMs;
    timerDisplay.textContent = format(left);
    timerDisplay.setAttribute("datetime", `PT${Math.ceil(left / 1000)}S`);
    const step = STEPS[stepIndex];
    if (timerStep) timerStep.textContent = `${stepIndex + 1} / ${STEPS.length} · ${step.title} · 목표 ${step.water}`;
    if (timerStart) timerStart.textContent = running ? "일시정지" : remainingMs < STEPS[stepIndex].seconds * 1000 ? "재개" : "시작";
    if (left <= 0 && running) {
      running = false;
      clearInterval(tickId);
      if (timerAnnounce) timerAnnounce.textContent = `${step.title} 단계가 끝났어요. 다음 단계로 넘어가세요.`;
      if (timerStart) timerStart.textContent = "시작";
    }
  }

  function startTimer() {
    if (running) {
      remainingMs = Math.max(0, deadline - Date.now());
      running = false;
      clearInterval(tickId);
    } else {
      deadline = Date.now() + remainingMs;
      running = true;
      tickId = setInterval(renderTimer, 250);
    }
    renderTimer();
  }

  if (timerStart) timerStart.addEventListener("click", startTimer);
  if (timerReset) {
    timerReset.addEventListener("click", () => {
      running = false;
      clearInterval(tickId);
      stepIndex = 0;
      remainingMs = STEPS[0].seconds * 1000;
      if (timerAnnounce) timerAnnounce.textContent = "";
      renderTimer();
    });
  }
  if (timerNext) {
    timerNext.addEventListener("click", () => {
      running = false;
      clearInterval(tickId);
      stepIndex = Math.min(STEPS.length - 1, stepIndex + 1);
      remainingMs = STEPS[stepIndex].seconds * 1000;
      if (timerAnnounce) timerAnnounce.textContent = `${STEPS[stepIndex].title} 단계로 이동했어요.`;
      renderTimer();
    });
  }
  renderTimer();
})();
