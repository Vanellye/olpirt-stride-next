import { createHash } from "node:crypto";

const CLAIM_EVIDENCE = Object.freeze({
  "physical-performance": ["measured-benchmark", "test-environment"],
  "optical-hardware": ["calibration-record", "physical-link-test", "safety-review"],
  "quantum-communication": ["quantum-device-attestation", "physical-protocol-test", "independent-review"],
  "post-quantum-security": ["algorithm-profile", "implementation-test", "independent-crypto-review"],
  unclonability: ["threat-model", "hardware-identity-test", "independent-review"],
  "internet-reachability": ["authorized-endpoint-test", "route-evidence", "timestamped-observation"],
  "production-isp": ["service-operations-evidence", "upstream-authorization", "compliance-review"]
});

const stable = value => {
  if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + stable(value[key])).join(",") + "}";
  }
  return JSON.stringify(value);
};
const digest = value => createHash("sha256").update(stable(value)).digest("hex");
const text = value => typeof value === "string" ? value.trim() : "";

function finding(kind, subject, evidence, correction, realignment, confidence = "static-indicator") {
  const identity = { kind, subject, evidence };
  return Object.freeze({
    findingId: digest(identity).slice(0, 24),
    kind,
    subject,
    confidence,
    evidence,
    rebuke: "The available evidence does not justify treating this condition as resolved or proven.",
    repentance: correction,
    realignment: realignment,
    status: "open"
  });
}

/**
 * RRS is a read-only evidence auditor over the existing OTI ablation graph.
 * It never executes inspected source, mutates files, or authorizes detachment.
 * Claims are supplied explicitly so prose matching cannot silently become a verdict.
 */
export function auditEthericalEvidence({ graph, claims = [], now = new Date().toISOString(), maxFindings = 2000 } = {}) {
  if (!graph || !["oti-ablation-graph/v1", "oti-ablation-graph/v2"].includes(graph.schema)) {
    throw new TypeError("A supported OTI ablation graph is required");
  }
  if (!Array.isArray(graph.nodes) || !Array.isArray(graph.edges) || !Array.isArray(graph.unresolved)) {
    throw new TypeError("Ablation graph is missing required collections");
  }
  if (!Array.isArray(claims)) throw new TypeError("claims must be an array");
  if (!Number.isSafeInteger(maxFindings) || maxFindings < 1 || maxFindings > 10000) throw new RangeError("maxFindings must be 1..10000");

  const findings = [];
  for (const unresolved of graph.unresolved) {
    if (findings.length >= maxFindings) break;
    const subject = text(unresolved.fromPath) || text(unresolved.expression) || "unresolved dependency";
    findings.push(finding(
      "unresolved-dependency",
      subject,
      [{ source: "ablation-graph", detail: unresolved }],
      "The dependency could not be resolved from the static scan. Preserve it as unknown; do not detach its source or consumers.",
      "Inspect the relevant runtime loader, build rule, native linkage, or configuration and add a focused fixture or explicit manual resolution."
    ));
  }

  for (const skipped of graph.skipped || []) {
    if (findings.length >= maxFindings) break;
    findings.push(finding(
      "incomplete-source-observation",
      text(skipped.path) || "source scan",
      [{ source: "ablation-graph", detail: skipped }],
      "The source inventory omitted this item because a scan boundary was reached. Absence from the graph is not evidence of absence from the project.",
      "Record the omission and rerun a bounded scan with an appropriate limit or a narrower explicit root."
    ));
  }

  for (const edge of graph.edges) {
    if (findings.length >= maxFindings) break;
    if (edge.kind === "network-endpoint" || edge.kind === "network-url-literal") {
      findings.push(finding(
        "network-destination-indicator",
        text(edge.fromPath) || text(edge.specifier) || "network destination",
        [{ source: "ablation-graph", detail: edge }],
        "A literal destination is only a static indicator; it does not prove runtime reachability, authorization, or actual data flow.",
        "Trace the call site and configuration, then validate destination ownership, transport authentication, consent, and route behavior in an isolated test."
      ));
    } else if (edge.kind === "shell-command-invocation" || edge.kind === "gradle-execution" || edge.kind === "cmake-build-command") {
      findings.push(finding(
        "external-execution-indicator",
        text(edge.fromPath) || text(edge.expression) || "build or shell execution",
        [{ source: "ablation-graph", detail: edge }],
        "The static record identifies a possible external command but does not establish its full effects or safety.",
        "Inspect the complete command path, arguments, environment, working directory, permissions, and side effects; test only in a disposable isolated environment."
      ));
    }
  }

  for (const claim of claims) {
    if (findings.length >= maxFindings) break;
    if (!claim || typeof claim !== "object" || !text(claim.id) || !text(claim.text) || !Object.hasOwn(CLAIM_EVIDENCE, claim.class)) {
      throw new TypeError("Each claim requires id, text, and a supported evidence class");
    }
    if (!Array.isArray(claim.evidence || [])) throw new TypeError("claim.evidence must be an array");
    const required = CLAIM_EVIDENCE[claim.class];
    const supplied = (claim.evidence || []).filter(item => item && text(item.kind) && text(item.ref));
    const present = new Set(supplied.map(item => item.kind));
    const missing = required.filter(kind => !present.has(kind));
    if (missing.length) {
      findings.push(finding(
        "unsupported-claim",
        claim.id,
        [{ source: "claim-register", claim: { id: claim.id, text: claim.text, class: claim.class } }, ...supplied.map(item => ({ source: "claim-evidence-reference", detail: item }))],
        "The claim is stronger than its referenced evidence. Preserve the claim as unverified and record which evidence is missing.",
        "Replace the wording with a bounded capability statement, or supply independently inspectable evidence for: " + missing.join(", ") + ".",
        "claim-evidence-gap"
      ));
    }
  }

  return Object.freeze({
    schema: "etherical-rrs-report/v1",
    generatedAt: now,
    mode: "read-only-evidence-audit",
    sourceGraph: { schema: graph.schema, nodeCount: graph.nodes.length, edgeCount: graph.edges.length, unresolvedCount: graph.unresolved.length },
    claimCount: claims.length,
    findings: Object.freeze(findings),
    truncated: findings.length >= maxFindings,
    summary: Object.freeze({
      total: findings.length,
      unresolvedDependencies: findings.filter(item => item.kind === "unresolved-dependency").length,
      incompleteObservations: findings.filter(item => item.kind === "incomplete-source-observation").length,
      networkIndicators: findings.filter(item => item.kind === "network-destination-indicator").length,
      externalExecutionIndicators: findings.filter(item => item.kind === "external-execution-indicator").length,
      unsupportedClaims: findings.filter(item => item.kind === "unsupported-claim").length
    }),
    invariants: Object.freeze([
      "source-not-executed",
      "source-not-mutated",
      "no-automatic-detachment",
      "no-automatic-approval",
      "evidence-reference-is-not-evidence-validation"
    ])
  });
}

export function ethericalClaimEvidenceRequirements() {
  return Object.freeze(Object.fromEntries(Object.entries(CLAIM_EVIDENCE).map(([key, values]) => [key, Object.freeze([...values])])));
}
