/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_WA_WORKER_URL?: string;
  readonly VITE_WA_APP_SECRET?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
