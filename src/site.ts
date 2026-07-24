// The canonical public address of this site, in one place.
//
// Social crawlers (LinkedIn, X, Slack, Facebook) do not resolve relative URLs
// in og:image / twitter:image, and they do not execute JavaScript. So the share
// tags must carry absolute URLs and must be present in the HTML that is served
// as-is. index.html writes them with a %SITE_URL% placeholder, which the
// siteUrl() Vite plugin substitutes at transform time — so the built
// dist/index.html is fully static, and this constant stays the only definition.
//
// No trailing slash: callers append their own path ("/", "/og-cover.png").
export const SITE_URL = "https://athanase-matabaro.github.io/kivu-site";
