export class OGQEntropy {
  constructor(provider = globalThis.crypto) {
    if (!provider || typeof provider.getRandomValues !== "function") {
      throw new Error("A Web Crypto-compatible entropy provider is required");
    }
    this.provider = provider;
  }

  status() {
    return Object.freeze({
      adapter: "OG-Q entropy boundary",
      provider: "Web Crypto getRandomValues",
      classification: "classical cryptographically secure pseudorandom generation",
      quantumHardware: false,
      hardwareAttestation: false,
      claim: "No quantum source or quantum hardware is asserted"
    });
  }

  randomBytes(length = 32) {
    if (!Number.isInteger(length) || length < 1 || length > 65536) {
      throw new RangeError("Entropy request must be between 1 and 65536 bytes");
    }
    return this.provider.getRandomValues(new Uint8Array(length));
  }
}
