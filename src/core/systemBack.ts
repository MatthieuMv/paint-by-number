import { App } from "@capacitor/app";

/** The back gesture of Android. Without this, it would close the game from anywhere. Returns to the home screen when there is nowhere left to go back to. */
export function listenToSystemBack(goBack: () => boolean): void {
  void App.addListener("backButton", () => {
    if (!goBack()) void App.minimizeApp();
  });
}
