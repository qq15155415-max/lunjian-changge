/** Resolve a public asset path against Vite `base` so GitHub Pages and local dev match. */
export function assetUrl(relativePath: string, base = import.meta.env.BASE_URL): string {
  const path = relativePath.replace(/^\.\//, '').replace(/^\//, '');
  const prefix = !base ? './' : base.endsWith('/') ? base : `${base}/`;
  return `${prefix}${path}`;
}
