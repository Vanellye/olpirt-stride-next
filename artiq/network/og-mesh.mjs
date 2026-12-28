export class MeshCoordinator {
  #nodes = new Map();
  #edges = [];

  addNode(node) {
    if (!node?.id || typeof node.id !== "string") throw new TypeError("Mesh node requires an id");
    this.#nodes.set(node.id, Object.freeze({ ...node }));
  }

  removeNode(id) {
    this.#nodes.delete(id);
    this.#edges = this.#edges.filter(edge => edge.from !== id && edge.to !== id);
  }

  addLink(link) {
    if (!link?.from || !link?.to || link.from === link.to) throw new TypeError("Mesh link requires distinct endpoints");
    if (!this.#nodes.has(link.from) || !this.#nodes.has(link.to)) throw new Error("Both mesh endpoints must be registered");
    this.#edges.push(Object.freeze({
      from: link.from,
      to: link.to,
      cost: Math.max(1, Number(link.cost) || 1),
      permitted: link.permitted !== false,
      bidirectional: link.bidirectional !== false
    }));
  }

  topology() {
    return Object.freeze({
      nodes: [...this.#nodes.values()],
      links: [...this.#edges]
    });
  }

  route(source, destination) {
    if (!this.#nodes.has(source) || !this.#nodes.has(destination)) return null;
    const distance = new Map([[source, 0]]);
    const previous = new Map();
    const pending = new Set(this.#nodes.keys());
    while (pending.size) {
      let current = null;
      for (const id of pending) {
        if (distance.has(id) && (current === null || distance.get(id) < distance.get(current))) current = id;
      }
      if (current === null || current === destination) break;
      pending.delete(current);
      for (const edge of this.#edges) {
        if (!edge.permitted) continue;
        let next = null;
        if (edge.from === current) next = edge.to;
        else if (edge.bidirectional && edge.to === current) next = edge.from;
        if (next === null || !pending.has(next)) continue;
        const candidate = distance.get(current) + edge.cost;
        if (!distance.has(next) || candidate < distance.get(next)) {
          distance.set(next, candidate);
          previous.set(next, current);
        }
      }
    }
    if (!distance.has(destination)) return null;
    const path = [destination];
    while (path[0] !== source) {
      const parent = previous.get(path[0]);
      if (!parent) return null;
      path.unshift(parent);
    }
    return Object.freeze({ source, destination, nodes: path, cost: distance.get(destination), hops: path.length - 1 });
  }
}
