/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Cloudflare Turnstile site key. Unset = widget dormant. */
  readonly VITE_TURNSTILE_SITE_KEY?: string;
}
