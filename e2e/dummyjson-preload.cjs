const originalFetch = globalThis.fetch;
const baseURL = process.env.DUMMYJSON_BASE_URL;

if (baseURL && typeof originalFetch === "function") {
  globalThis.fetch = function fetch(input, init) {
    let url;

    if (typeof input === "string") {
      url = input;
    } else if (input instanceof URL) {
      url = input.href;
    } else if (input && typeof input.url === "string") {
      url = input.url;
    } else {
      return originalFetch.call(this, input, init);
    }

    if (url.startsWith("https://dummyjson.com/")) {
      const target = new URL(url);
      const base = new URL(baseURL);
      url = new URL(
        `${base.pathname.replace(/\/$/, "")}${target.pathname}${target.search}`,
        base.origin,
      ).toString();
    }

    return originalFetch.call(this, url, init);
  };
}
