export class NetworkCore {
  #adapters = new Map();
  #links = new Map();
  #listeners = new Set();

  registerTransport(adapter) {
    if (!adapter || typeof adapter.name !== "string" || !adapter.name.trim()) {
      throw new TypeError("Transport adapter requires a stable name");
    }
    if (typeof adapter.discover !== "function") {
      throw new TypeError("Transport adapter requires discover()");
    }
    if (this.#adapters.has(adapter.name)) {
      throw new Error("Transport already registered: " + adapter.name);
    }
    this.#adapters.set(adapter.name, adapter);
    this.#emit("transport-registered", { name: adapter.name });
  }

  subscribe(listener) {
    if (typeof listener !== "function") throw new TypeError("Listener must be a function");
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  async discover() {
    const results = await Promise.all([...this.#adapters.values()].map(async adapter => {
      try {
        const links = await adapter.discover();
        return (links || []).map(link => ({
          ...link,
          transport: link.transport || adapter.name,
          state: link.state || "discovered",
          measuredAt: link.measuredAt || new Date().toISOString()
        }));
      } catch (error) {
        this.#emit("adapter-error", { name: adapter.name, message: error.message });
        return [];
      }
    }));
    this.#links.clear();
    for (const link of results.flat()) {
      if (!link.id || this.#links.has(link.id)) throw new Error("Missing or duplicate link id");
      this.#links.set(link.id, Object.freeze(link));
    }
    const snapshot = this.snapshot();
    this.#emit("discovery-complete", snapshot);
    return snapshot;
  }

  async connect(linkId) {
    const link = this.#links.get(linkId);
    if (!link) throw new Error("Unknown link: " + linkId);
    const adapter = this.#adapters.get(link.transport);
    if (!adapter || typeof adapter.connect !== "function") {
      throw new Error("Transport does not support connect()");
    }
    if (link.authorized !== true) throw new Error("Link is not explicitly authorized for use");
    await adapter.connect(linkId);
    this.#links.set(linkId, Object.freeze({ ...link, state: "connected" }));
    this.#emit("link-connected", { id: linkId });
    return this.#links.get(linkId);
  }

  snapshot() {
    const links = [...this.#links.values()];
    return Object.freeze({
      links,
      transports: [...this.#adapters.keys()],
      connected: links.filter(link => link.state === "connected").length,
      internetCandidates: links.filter(link => link.state === "connected" && link.internet === true && link.authorized === true).length
    });
  }

  #emit(type, detail) {
    for (const listener of this.#listeners) {
      try { listener({ type, detail }); } catch { /* observers cannot break the network core */ }
    }
  }
}

export class VirtualTransportAdapter {
  constructor(name, links = []) {
    this.name = name;
    this.links = links.map(link => ({ ...link, transport: name, simulated: true }));
  }
  async discover() { return this.links.map(link => ({ ...link })); }
  async connect(id) {
    const link = this.links.find(item => item.id === id);
    if (!link) throw new Error("Unknown virtual link: " + id);
    if (link.authorized === false) throw new Error("Virtual link is not authorized");
    link.state = "connected";
    return { ...link };
  }
}
