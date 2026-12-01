/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** Set in the hosted demo build. */
  readonly VITE_DEMO?: string;
  /** YYYY-MM-DD the demo is pinned to. */
  readonly VITE_DEMO_DATE?: string;
}
