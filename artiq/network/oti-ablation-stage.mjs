import { createHash, createPublicKey, verify as verifySignature } from "node:crypto";
import { simulateOtiAblation } from "./oti-ablation-core.mjs";

const digest = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");


/**
 * Prepare an evidence-gated replacement proposal. This function never detaches,
 * writes source files, launches code, or grants capabilities.
 *
 * Required evidence is explicit and independently inspectable:
 * - graph: a supported static inventory
 * - targetIds/replacementIds: nodes in that graph
 * - contract: named semantic contract and passing contract-test evidence
 * - verification: Ed25519 signatures from explicitly trusted, authorized issuers
 */
export function otiVerificationPayload({ graph, targetIds, replacementIds, contract } = {}) {
  const graphDigest = digest({ schema: graph?.schema, nodes: graph?.nodes, edges: graph?.edges, unresolved: graph?.unresolved });
  const contractDigest = digest(contract ?? null);
  return JSON.stringify({
    schema: "oti-ablation-verification/v1",
    graphDigest,
    targetIds: [...(targetIds ?? [])].sort(),
    replacementIds: [...(replacementIds ?? [])].sort(),
    contractDigest
  });
}

export function stageOtiReplacement({
  graph,
  targetIds = [],
  replacementIds = [],
  contract,
  verification = [],
  trustedIssuers = {},
  now = Date.now()
} = {}) {
  if (!["oti-ablation-graph/v1", "oti-ablation-graph/v2"].includes(graph?.schema)) {
    throw new TypeError("A supported OG/OTI dependency graph is required");
  }
  if (!Array.isArray(targetIds) || !targetIds.length) throw new TypeError("At least one target node is required");
  if (!Array.isArray(replacementIds) || !replacementIds.length) throw new TypeError("At least one replacement node is required");
  if (!contract || typeof contract.name !== "string" || !contract.name.trim()) throw new TypeError("A named semantic contract is required");
  if (!Array.isArray(contract.tests) || !contract.tests.length) throw new TypeError("Contract test evidence is required");
  const nodes = new Map(graph.nodes.map(node => [node.id, node]));
  for (const id of [...targetIds, ...replacementIds]) if (!nodes.has(id)) throw new Error("Unknown graph node: " + id);
  const targets = [...new Set(targetIds)];
  const replacements = [...new Set(replacementIds)];
  if (targets.some(id => replacements.includes(id))) throw new Error("A node cannot be both target and replacement");
  const cut = simulateOtiAblation(graph, targets);
  const tests = contract.tests.map(test => ({
    id: String(test.id ?? ""),
    status: test.status === "passed" ? "passed" : "not-passed",
    evidenceDigest: typeof test.evidenceDigest === "string" ? test.evidenceDigest : null
  }));
  const validTests = tests.length > 0 && tests.every(test =>
    test.id && test.status === "passed" && /^[a-f0-9]{64}$/i.test(test.evidenceDigest ?? "")
  );
  const signedPayload = otiVerificationPayload({ graph, targetIds: targets, replacementIds: replacements, contract });
  const validVerifications = verification.filter(item => {
    if (!item || typeof item.issuer !== "string" || !item.issuer.trim() ||
        item.algorithm !== "Ed25519" || typeof item.signature !== "string") return false;
    const trust = trustedIssuers[item.issuer];
    if (!trust || trust.authorized !== true || !Array.isArray(trust.scopes) ||
        !trust.scopes.includes("oti-ablation:verify") || typeof trust.publicKey !== "string") return false;
    try {
      const key = createPublicKey(trust.publicKey);
      return key.asymmetricKeyType === "ed25519" &&
        verifySignature(null, Buffer.from(signedPayload), key, Buffer.from(item.signature, "base64"));
    } catch { return false; }
  });
  const uniqueIssuers = new Set(validVerifications.map(item => item.issuer));
  const unknownCriticalEdges = (graph.unresolved ?? []).filter(item =>
    targets.includes(item.from) || targets.includes(item.fromId)
  );
  const gates = {
    graphInventoryPresent: graph.nodes.length > 0,
    replacementNodesPresent: replacements.length > 0,
    semanticContractNamed: true,
    contractTestsPassedWithDigests: validTests,
    independentCryptographicVerifications: uniqueIssuers.size >= 2,
    noUnresolvedTargetDependencies: unknownCriticalEdges.length === 0,
    noStrandedConsumers: cut.potentiallyStrandedConsumers.length === 0
  };
  const ready = Object.values(gates).every(Boolean);
  const proposal = {
    schema: "oti-ablation-stage/v1",
    stage: ready ? "verified-candidate" : "evidence-incomplete",
    createdAt: new Date(now).toISOString(),
    graphDigest: digest({ schema: graph.schema, nodes: graph.nodes, edges: graph.edges, unresolved: graph.unresolved }),
    targets: targets.map(id => ({ id, path: nodes.get(id).path, sha256: nodes.get(id).sha256 })),
    replacements: replacements.map(id => ({ id, path: nodes.get(id).path, sha256: nodes.get(id).sha256 })),
    contract: { name: contract.name, tests },
    verification: validVerifications.map(({ issuer, algorithm }) => ({ issuer, algorithm, verified: true })),
    gates,
    blockers: [
      ...(unknownCriticalEdges.length ? ["unresolved dependencies originate from target components"] : []),
      ...(cut.potentiallyStrandedConsumers.length ? ["one or more consumers may be stranded"] : []),
      ...(!validTests ? ["semantic contract tests lack complete passing evidence and SHA-256 digests"] : []),
      ...(uniqueIssuers.size < 2 ? ["two distinct trusted, authorized Ed25519 verification signatures over the exact proposal payload are required"] : [])
    ],
    simulation: cut,
    mutationPerformed: false,
    activationPermitted: false,
    note: "Staging is a proposal only. Detachment and attachment require a separate reviewed operation and explicit authorization."
  };
  return proposal;
}
