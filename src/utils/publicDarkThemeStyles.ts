export const PUBLIC_DARK_THEME_STORAGE_KEY = 'homeDarkTheme';

let publicDarkThemeStylesPromise: Promise<unknown> | null = null;

export const loadPublicDarkThemeStyles = () => {
  publicDarkThemeStylesPromise ||= import('../darkTheme.css').catch((error) => {
    publicDarkThemeStylesPromise = null;
    throw error;
  });

  return publicDarkThemeStylesPromise;
};
