import "@testing-library/jest-dom/vitest";

class MemoryStorage implements Storage {
  private m = new Map<string, string>();
  get length() {
    return this.m.size;
  }
  clear() {
    this.m.clear();
  }
  getItem(key: string) {
    return this.m.has(key) ? this.m.get(key)! : null;
  }
  key(index: number) {
    return Array.from(this.m.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.m.delete(key);
  }
  setItem(key: string, value: string) {
    this.m.set(key, String(value));
  }
}

if (typeof window !== "undefined") {
  const ls = (window as unknown as { localStorage?: Storage }).localStorage;
  if (!ls || typeof ls.getItem !== "function") {
    Object.defineProperty(window, "localStorage", { value: new MemoryStorage(), configurable: true, writable: true });
  }
  const ss = (window as unknown as { sessionStorage?: Storage }).sessionStorage;
  if (!ss || typeof ss.getItem !== "function") {
    Object.defineProperty(window, "sessionStorage", { value: new MemoryStorage(), configurable: true, writable: true });
  }
}

