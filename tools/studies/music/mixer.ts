import { icon } from "./icons";

const get = <Element extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as Element;

/** Manual faders persist per performance. The comparison bypasses all edits. */
export function createMixer(names: Record<string, string>, changed: () => void, parts?: string[]) {
  let previewDefault = false;
  const compare = get<HTMLButtonElement>("compare");
  const resetMix = get<HTMLButtonElement>("resetMix");
  function mixerRow([id, name]: [string, string]) {
    const row = document.createElement("div");
    row.className = "channel";
    row.innerHTML = `<button id="part-${id}"></button><label for="level-${id}">${name}</label>
      <input id="level-${id}" type="range"><output></output>
      <button class="revert" id="reset-${id}">${icon("restart")}</button>`;
    const button = row.querySelector("button")!;
    const slider = row.querySelector("input")!;
    const reset = row.querySelector<HTMLButtonElement>(".revert")!;
    reset.ariaLabel = reset.title = "Return " + name + " to painting progress";
    const state = { level: undefined as number | undefined, muted: false };
    button.onclick = () => {
      state.muted = !state.muted;
      changed();
    };
    slider.oninput = () => {
      state.level = Number(slider.value) / 100;
      state.muted = false;
      changed();
    };
    reset.onclick = () => {
      state.level = undefined;
      state.muted = false;
      changed();
      slider.focus();
    };
    return { row, name, button, slider, reset, state, output: row.querySelector("output")! };
  }
  const rows = Object.entries(names).map(mixerRow);
  const elements = rows.map(({ row }, index) => {
    if (!parts) return row;
    const wrapper = document.createElement("div");
    wrapper.className = "layer";
    const caption = document.createElement("small");
    caption.textContent = parts[index]!;
    wrapper.append(row, caption);
    return wrapper;
  });

  function mount() {
    get("sections").replaceChildren(...elements);
    compare.onclick = () => {
      previewDefault = !previewDefault;
      changed();
    };
    resetMix.onclick = () => {
      previewDefault = false;
      for (const { state } of rows) {
        state.level = undefined;
        state.muted = false;
      }
      changed();
    };
  }

  function apply(blend: number[]) {
    const edited = rows.some(({ state }) => state.level !== undefined || state.muted);
    compare.disabled = resetMix.disabled = !edited;
    compare.textContent = previewDefault ? "Hear my mix" : "Hear default";
    get("mixHint").textContent = previewDefault ? "Default mix" : edited ? "Your mix" : "Sliders follow progress";
    rows.forEach(({ row, name, button, slider, reset, state, output }, i) => {
      const fixed = !previewDefault && state.level !== undefined;
      const silent = !previewDefault && state.muted;
      const level = previewDefault ? blend[i]! : state.level ?? blend[i]!;
      blend[i] = silent ? 0 : level;
      row.classList.toggle("off", silent);
      button.disabled = slider.disabled = previewDefault;
      reset.disabled = !fixed && !silent;
      button.ariaLabel = button.title = (silent ? "Unmute " : "Mute ") + name;
      button.innerHTML = icon(silent ? "muted" : "sound");
      slider.value = String(Math.round(level * 100));
      slider.title = fixed ? "Fixed level" : "Follows painting progress";
      slider.setAttribute("aria-valuetext", slider.value + "%, " + (silent ? "muted" : slider.title));
      slider.style.setProperty("--value", slider.value + "%");
      output.value = silent ? "Off" : slider.value + "%";
    });
  }

  return { mount, apply };
}
