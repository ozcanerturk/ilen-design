export const PUBLIC_DARK_THEME_STORAGE_KEY = 'homeDarkTheme';

// darkTheme.css artik ANA CSS paketinde statik yukleniyor (globals.css ->
// @import "../darkTheme.css", .public-dark-theme ile kapili). Eskiden burada
// dinamik import() ile lazy yukleniyordu ama bu React mount SONRASI gelip acik
// tema flash'ina sebep oluyordu. Loader artik no-op; cagiranlar kirilmasin diye
// imza korunuyor (cozulmus Promise doner).
export const loadPublicDarkThemeStyles = (): Promise<void> => Promise.resolve();
