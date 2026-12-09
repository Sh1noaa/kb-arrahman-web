/// <reference types="vite/client" />

declare module 'alpinejs' {
  interface AlpineStatic {
    start(): void;
    initTree(el: HTMLElement): void;
  }
  const Alpine: AlpineStatic;
  export default Alpine;
}
