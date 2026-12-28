import { randomUUID } from "node:crypto";

/**
 * Minimal ISP service control plane: subscribers, service plans and sessions.
 * This is not a packet-forwarding gateway, billing processor, RIR allocation,
 * peering implementation, or regulatory compliance system.
 */
export class ProviderControlPlane {
  #plans = new Map();
  #subscribers = new Map();
  #sessions = new Map();

  addPlan({ id, name, downBps, upBps, monthlyBytes, enabled = true }) {
    if (!id || !name || !Number.isFinite(downBps) || !Number.isFinite(upBps)) throw new TypeError("Invalid service plan");
    this.#plans.set(id, Object.freeze({ id, name, downBps, upBps, monthlyBytes: Math.max(0, Number(monthlyBytes) || 0), enabled: enabled === true }));
  }

  provisionSubscriber({ id, planId, status = "pending", authorized = false }) {
    if (!id || !this.#plans.has(planId)) throw new Error("Subscriber id and existing plan are required");
    if (!["pending", "active", "suspended"].includes(status)) throw new Error("Invalid subscriber status");
    if (status === "active" && authorized !== true) throw new Error("Activation requires explicit authorization");
    const subscriber = Object.freeze({ id, planId, status, authorized: authorized === true, createdAt: Date.now() });
    this.#subscribers.set(id, subscriber);
    return subscriber;
  }

  openSession(subscriberId) {
    const subscriber = this.#subscribers.get(subscriberId);
    if (!subscriber || subscriber.status !== "active" || !subscriber.authorized) throw new Error("Subscriber is not authorized for service");
    const plan = this.#plans.get(subscriber.planId);
    if (!plan?.enabled) throw new Error("Service plan is disabled");
    const session = Object.freeze({ id: randomUUID(), subscriberId, planId: plan.id, openedAt: Date.now(), state: "provisioned-not-forwarding" });
    this.#sessions.set(session.id, session);
    return session;
  }

  getSessionContext(session) {
    if (!session?.id || this.#sessions.get(session.id) !== session) throw new Error("Session handle is not active or was not issued by this provider");
    const subscriber = this.#subscribers.get(session.subscriberId);
    const plan = this.#plans.get(session.planId);
    if (!subscriber || subscriber.status !== "active" || !subscriber.authorized || !plan?.enabled) {
      throw new Error("Subscriber or service plan is no longer eligible");
    }
    return Object.freeze({ session, subscriber, plan });
  }

  closeSession(session) {
    if (!session?.id || this.#sessions.get(session.id) !== session) return false;
    return this.#sessions.delete(session.id);
  }

  snapshot() {
    return Object.freeze({
      plans: [...this.#plans.values()],
      subscribers: [...this.#subscribers.values()],
      sessions: [...this.#sessions.values()],
      packetForwarding: false,
      billing: false,
      liveInternetService: false
    });
  }
}
