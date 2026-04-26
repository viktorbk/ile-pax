const logos = {
  logo1: `
    <img src="ile.webp" alt="ILE logo">
  `,
  logo2: `
    <img class="wide-logo" src="edition-transparent.png" alt="Edition logo">
  `,
  logo3: `
    <svg viewBox="0 0 120 120" role="img" aria-label="Logo 3">
      <path d="M60 8 108 36v48l-48 28L12 84V36L60 8Z" fill="#244c8f"/>
      <path d="M60 27a33 33 0 1 1 0 66 33 33 0 0 1 0-66Z" fill="#fffdfa"/>
      <path d="M39 61h42M60 40v42" stroke="#244c8f" stroke-width="12" stroke-linecap="round"/>
      <circle cx="60" cy="60" r="10" fill="#e85d4f"/>
    </svg>
  `,
  logo4: `
    <svg viewBox="0 0 120 120" role="img" aria-label="Logo 4">
      <circle cx="60" cy="60" r="54" fill="#fffdfa" stroke="#061018" stroke-width="10"/>
      <path d="M26 69 58 28l36 64H63l-8-15H42l-6 15H24l2-23Z" fill="#e85d4f"/>
      <path d="M48 65h22L58 43 48 65Z" fill="#fffdfa"/>
    </svg>
  `,
  logo5: `
    <svg viewBox="0 0 120 120" role="img" aria-label="Logo 5">
      <rect x="14" y="14" width="92" height="92" rx="46" fill="#f6b73c"/>
      <path d="M31 65c22-30 36-30 58 0" fill="none" stroke="#061018" stroke-width="12" stroke-linecap="round"/>
      <path d="M33 77h54" stroke="#061018" stroke-width="12" stroke-linecap="round"/>
      <path d="M60 26v28" stroke="#fffdfa" stroke-width="12" stroke-linecap="round"/>
    </svg>
  `
};

const storageKey = "pickup-sign-settings";
const defaultLines = ["Halldór", "Jón", "Jóhannesson"];
const defaultState = {
  lines: defaultLines,
  logo: "logo1"
};

const displayPage = document.querySelector("#displayPage");
const settingsPage = document.querySelector("#settingsPage");
const openSettings = document.querySelector("#openSettings");
const closeSettings = document.querySelector("#closeSettings");
const settingsForm = document.querySelector("#settingsForm");
const lineInputs = [...document.querySelectorAll(".line-input")];
const nameDisplay = document.querySelector("#nameDisplay");
const logoDisplay = document.querySelector("#logoDisplay");
const logoInputs = [...document.querySelectorAll('input[name="logoChoice"]')];
const logoSwatches = [...document.querySelectorAll(".logo-swatch")];

let state = loadState();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    const oldDefaults = ["Passenger Name", "Viktor Borgar Kjartansson"];
    const savedLines = normalizeLines(saved?.lines);
    const migratedLines = normalizeLines(oldDefaults.includes(saved?.name) ? defaultLines : saved?.name);
    return {
      ...defaultState,
      ...saved,
      lines: savedLines.length ? savedLines : migratedLines,
      logo: logos[saved?.logo] ? saved.logo : defaultState.logo
    };
  } catch {
    return { ...defaultState };
  }
}

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function normalizeLines(value) {
  if (Array.isArray(value)) {
    return value.map((line) => line.trim()).filter(Boolean).slice(0, 5);
  }

  if (typeof value === "string") {
    return value.trim().replace(/\s+/g, " ").split(" ").filter(Boolean).slice(0, 5);
  }

  return [];
}

function renderLogoSwatches() {
  logoSwatches.forEach((swatch) => {
    swatch.innerHTML = logos[swatch.dataset.logo] || logos.logo1;
  });
}

function renderDisplay() {
  const lines = normalizeLines(state.lines);
  const displayLines = lines.length ? lines : defaultLines;
  nameDisplay.innerHTML = displayLines.map((line) => `<span class="name-line">${escapeHtml(line)}</span>`).join("");
  logoDisplay.innerHTML = logos[state.logo] || logos.logo1;
  requestAnimationFrame(fitNameToScreen);
}

function fitNameToScreen() {
  const lines = [...nameDisplay.querySelectorAll(".name-line")];
  if (!lines.length) {
    return;
  }

  const frame = document.querySelector(".screen-frame");
  const nameBox = nameDisplay.getBoundingClientRect();
  const frameBox = frame.getBoundingClientRect();
  const rightGap = Math.max(8, frame.clientWidth * 0.015);
  const availableWidth = Math.max(220, frameBox.right - nameBox.left - rightGap);

  document.documentElement.style.setProperty("--name-width", `${availableWidth}px`);
  document.documentElement.style.setProperty("--name-size", "100px");

  const textStyle = getComputedStyle(lines[0]);
  const canvas = fitNameToScreen.canvas || document.createElement("canvas");
  fitNameToScreen.canvas = canvas;
  const context = canvas.getContext("2d");
  context.font = `${textStyle.fontWeight} 100px ${textStyle.fontFamily}`;

  const widestLineWidth = Math.max(
    ...lines.map((line) => measureSpacedText(context, line.textContent.toUpperCase(), textStyle.letterSpacing))
  );
  let best = Math.floor((availableWidth / widestLineWidth) * 100);
  const maxHeight = frame.clientHeight * 0.95;

  document.documentElement.style.setProperty("--name-size", `${Math.max(38, best)}px`);

  while (best > 38 && measuredNameHeight(lines) > maxHeight) {
    best -= 4;
    document.documentElement.style.setProperty("--name-size", `${best}px`);
  }
}

function measuredNameHeight(lines) {
  return lines.reduce((total, line) => total + line.getBoundingClientRect().height, 0);
}

function measureSpacedText(context, value, letterSpacing) {
  const spacing = letterSpacing.endsWith("px") ? parseFloat(letterSpacing) : 0;
  const addedSpacing = Math.max(0, value.length - 1) * spacing;
  return context.measureText(value).width + addedSpacing;
}

function syncForm() {
  const lines = normalizeLines(state.lines);
  lineInputs.forEach((input, index) => {
    input.value = lines[index] || "";
  });
  logoInputs.forEach((input) => {
    input.checked = input.value === state.logo;
  });
}

function showSettings() {
  syncForm();
  displayPage.hidden = true;
  settingsPage.hidden = false;
  requestAnimationFrame(() => lineInputs[0]?.focus());
}

function showDisplay() {
  settingsPage.hidden = true;
  displayPage.hidden = false;
  renderDisplay();
}

function selectedLogo() {
  return logoInputs.find((input) => input.checked)?.value || defaultState.logo;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[char];
  });
}

logoInputs.forEach((input) => {
  input.addEventListener("change", () => {
    if (!input.checked && !logoInputs.some((item) => item.checked)) {
      input.checked = true;
      return;
    }

    if (input.checked) {
      logoInputs.forEach((item) => {
        if (item !== input) {
          item.checked = false;
        }
      });
    }
  });
});

settingsForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const lines = normalizeLines(lineInputs.map((input) => input.value));
  state = {
    lines: lines.length ? lines : defaultLines,
    logo: selectedLogo()
  };
  saveState();
  showDisplay();
});

openSettings.addEventListener("click", showSettings);
closeSettings.addEventListener("click", showDisplay);
window.addEventListener("resize", fitNameToScreen);

renderLogoSwatches();
syncForm();
renderDisplay();
