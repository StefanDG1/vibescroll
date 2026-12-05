export const appThemePreferenceKey = "vibescroll-theme";

export const readAppThemeBeforePaint = `(() => {
  try {
    const preference = localStorage.getItem(${JSON.stringify(appThemePreferenceKey)});
    if (preference === "light" || preference === "dark") {
      document.documentElement.dataset.appTheme = preference;
    }
  } catch {
    // The stylesheet uses the device preference when storage is unavailable.
  }
})();`;
