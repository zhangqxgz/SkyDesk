/// <reference types="vite/client" />

interface Window {
  __TAURI_INTERNALS__?: unknown;
}

declare module "*?url" {
  const source: string;
  export default source;
}
