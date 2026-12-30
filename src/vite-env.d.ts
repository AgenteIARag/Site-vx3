/// <reference types="vite/client" />

interface Window {
  oaiq?: (...args: unknown[]) => void;
  dataLayer?: Record<string, unknown>[];
  gtag?: (...args: unknown[]) => void;
}
