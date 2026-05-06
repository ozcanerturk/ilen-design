export const extractYoutubeId = (url: string | undefined) => {
  if (!url) return null;

  const normalizeId = (value: string | null | undefined) => {
    const cleanValue = value?.trim();
    if (!cleanValue) return null;
    const [id] = cleanValue.split(/[?&#/]/);
    return /^[A-Za-z0-9_-]{6,}$/.test(id) ? id : null;
  };

  const normalizedUrl = url.trim();
  const directId = normalizeId(normalizedUrl);
  if (directId === normalizedUrl) return directId;

  try {
    const parsedUrl = new URL(
      /^https?:\/\//i.test(normalizedUrl) ? normalizedUrl : `https://${normalizedUrl}`
    );
    const hostname = parsedUrl.hostname.replace(/^www\./i, '').replace(/^m\./i, '');

    if (hostname === 'youtu.be') {
      return normalizeId(parsedUrl.pathname.split('/').filter(Boolean)[0]);
    }

    if (hostname === 'youtube.com' || hostname === 'youtube-nocookie.com') {
      if (parsedUrl.pathname === '/watch') {
        return normalizeId(parsedUrl.searchParams.get('v'));
      }

      const [route, id] = parsedUrl.pathname.split('/').filter(Boolean);
      if (route && ['embed', 'v', 'shorts', 'live'].includes(route)) {
        return normalizeId(id);
      }
    }
  } catch {
    // Fall through to regex parsing for partial URLs.
  }

  const match = normalizedUrl.match(
    /(?:youtu\.be\/|(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:embed\/|v\/|shorts\/|live\/|watch\?v=|watch\?.+&v=))([^&?/]+)/i
  );
  return normalizeId(match?.[1]);
};
