export const ALLOWED_MEDIA_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v',
  'image/jpg',
  'video/avi',
].slice(0, 7);
export const ALLOWED_MEDIA_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime';
export const MAX_MEDIA_FILES = 10;
export const MAX_MEDIA_BYTES = 30 * 1024 * 1024;

export function isSafeMediaUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url, window.location.origin);
    return ['http:', 'https:', 'blob:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

export function isVideoItem(item) {
  if (!item) return false;
  if (item.resourceType === 'video') return true;
  if (typeof item.mimeType === 'string' && item.mimeType.startsWith('video/')) return true;
  return typeof item.url === 'string' && /\.(mp4|webm|mov)(\?.*)?$/i.test(item.url);
}

export function getPostMedia(post) {
  if (Array.isArray(post?.media) && post.media.length > 0) {
    return post.media
      .filter((m) => m && isSafeMediaUrl(m.url))
      .map((m) => ({
        url: m.url,
        publicId: m.publicId || null,
        resourceType: isVideoItem(m) ? 'video' : 'image',
      }));
  }
  if (post?.image?.url && isSafeMediaUrl(post.image.url)) {
    return [{
      url: post.image.url,
      publicId: post.image.publicId || null,
      resourceType: isVideoItem(post.image) ? 'video' : 'image',
    }];
  }
  return [];
}
