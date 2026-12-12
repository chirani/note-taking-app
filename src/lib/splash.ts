import * as SplashScreen from "expo-splash-screen";

let hidden = false;

/**
 * Hides the native splash screen once, after the first real screen has laid
 * out. Called from the possible startup screens so the splash is never lifted
 * over an empty navigator or a redirect that has not committed yet.
 */
export function hideSplashOnce() {
  if (hidden) return;

  hidden = true;
  void SplashScreen.hideAsync();
}
