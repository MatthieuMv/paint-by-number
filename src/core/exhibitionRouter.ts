import { Capacitor } from "@capacitor/core";
import { findPainting, type CatalogEntry } from "../levels/catalog";

type Panel = "settings" | "story";

interface Route {
  /** No painting means the wall. A painting opens on its title. */
  painting?: CatalogEntry;
  canvas?: boolean;
  panel?: Panel;
}

function readRoute(): Route {
  const parameters = new URLSearchParams(location.search);
  const painting = findPainting(parameters.get("painting"));
  const canvas = !!painting && parameters.get("view") === "canvas";
  const panel = parameters.get("panel");
  if (panel === "settings" || (panel === "story" && painting && !canvas)) return { painting, canvas, panel };
  return { painting, canvas };
}

function addressOf({ painting, canvas, panel }: Route): URL {
  const address = new URL(location.href);
  const parameters = address.searchParams;
  if (painting) parameters.set("painting", painting.card.identifier);
  else parameters.delete("painting");
  if (canvas) parameters.set("view", "canvas");
  else parameters.delete("view");
  if (panel) parameters.set("panel", panel);
  else parameters.delete("panel");
  return address;
}

function parentOf({ painting, canvas, panel }: Route): Route | null {
  if (panel) return { painting, canvas };
  if (canvas) return { painting };
  return painting ? {} : null;
}

/** One history entry per menu level. The native app uses the same parents without changing its WebView history. */
export class ExhibitionRouter {
  private readonly web = !Capacitor.isNativePlatform();
  current = readRoute();

  constructor(private readonly onChange: () => void) {
    if (!this.web) return;
    // Give direct links their missing parents once. A reload already has them.
    if (!history.state?.allegory) {
      const path = [this.current];
      for (let parent = parentOf(this.current); parent; parent = parentOf(parent)) path.unshift(parent);
      history.replaceState({ allegory: true }, "", addressOf(path[0]!));
      for (const route of path.slice(1)) history.pushState({ allegory: true }, "", addressOf(route));
    }
    window.addEventListener("popstate", () => {
      this.current = readRoute();
      this.onChange();
    });
  }

  private push(route: Route): void {
    this.current = route;
    if (this.web) history.pushState({ allegory: true }, "", addressOf(route));
    this.onChange();
  }

  showTitle(painting: CatalogEntry): void {
    if (!this.current.painting) return this.push({ painting });
    // Swiping between titles stays at the same depth.
    if (this.current.painting === painting) return;
    this.current = { painting };
    if (this.web) history.replaceState({ allegory: true }, "", addressOf(this.current));
  }

  showCanvas(): void {
    const { painting, canvas, panel } = this.current;
    if (painting && !canvas && !panel) this.push({ painting, canvas: true });
  }

  showPanel(panel: Panel): void {
    if (!this.current.panel) this.push({ ...this.current, panel });
  }

  back(): boolean {
    const parent = parentOf(this.current);
    if (!parent) return false;
    if (this.web) history.back();
    else {
      this.current = parent;
      this.onChange();
    }
    return true;
  }
}
