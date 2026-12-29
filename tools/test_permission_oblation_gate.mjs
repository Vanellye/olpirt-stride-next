import test from "node:test";
import assert from "node:assert/strict";
import { evaluatePermissionRequest } from "../artiq/network/permission-oblation-gate.mjs";

const now = Date.parse("2030-01-01T00:00:00.000Z");
const base = {
  request: {
    requestId:"req-1", nonce:"nonce-1", principalId:"user-device-1", deviceKeyId:"key-1",
    action:"data.read", resource:"/profile", destination:"local", policyVersion:"pog/0.1",
    issuedAt:"2029-12-31T23:59:00.000Z", expiresAt:"2030-01-01T00:05:00.000Z"
  },
  policy:{version:"pog/0.1",revokedPrincipalIds:[]},
  principal:{id:"user-device-1",verified:true},
  device:{keyId:"key-1",verified:true,revoked:false},
  grant:{principalId:"user-device-1",deviceKeyId:"key-1",action:"data.read",resource:"/profile",destination:"local",policyVersion:"pog/0.1",expiresAt:"2030-01-01T00:04:00.000Z",verified:true,revoked:false},
  now, nonceAlreadySeen:false
};

test("allows only an exact, verified, unexpired grant",()=>{
  const result=evaluatePermissionRequest(base);
  assert.equal(result.state,"ALLOW");
  assert.equal(result.reason,"exact-scope-authorized");
});

test("denies missing or unknown request fields",()=>{
  const missing={...base,request:{...base.request,nonce:""}};
  const extra={...base,request:{...base.request,allowAll:true}};
  assert.equal(evaluatePermissionRequest(missing).state,"DENY");
  assert.equal(evaluatePermissionRequest(extra).reason,"unknown-request-fields");
});

test("holds when authentication, device proof, grant or nonce state is unverified",()=>{
  assert.equal(evaluatePermissionRequest({...base,principal:{id:"user-device-1",verified:false}}).state,"HOLD");
  assert.equal(evaluatePermissionRequest({...base,device:{keyId:"key-1",verified:false}}).state,"HOLD");
  assert.equal(evaluatePermissionRequest({...base,grant:{...base.grant,verified:false}}).state,"HOLD");
  assert.equal(evaluatePermissionRequest({...base,nonceAlreadySeen:null}).reason,"nonce-state-unverified");
});

test("denies replay, revoked identity, identity mismatch and scope escalation",()=>{
  assert.equal(evaluatePermissionRequest({...base,nonceAlreadySeen:true}).reason,"replayed-nonce");
  assert.equal(evaluatePermissionRequest({...base,policy:{...base.policy,revokedPrincipalIds:["user-device-1"]}}).reason,"principal-revoked");
  assert.equal(evaluatePermissionRequest({...base,request:{...base.request,destination:"external"}}).reason,"request-identity-binding-mismatch");
  assert.equal(evaluatePermissionRequest({...base,grant:{...base.grant,action:"*"}}).reason,"grant-scope-mismatch");
});

test("holds policy version conflicts and denies expired requests",()=>{
  assert.equal(evaluatePermissionRequest({...base,request:{...base.request,policyVersion:"pog/0.2"}}).state,"HOLD");
  assert.equal(evaluatePermissionRequest({...base,request:{...base.request,expiresAt:"2029-12-31T23:59:30.000Z"}}).reason,"request-expired-or-not-yet-valid");
});

test("requires a distinct human approver for sensitive actions",()=>{
  const request={...base.request,action:"route.change"};
  const grant={...base.grant,action:"route.change"};
  const input={...base,request,grant};
  assert.equal(evaluatePermissionRequest(input).reason,"human-approval-required");
  const self={...input,approval:{verified:true,actorId:"user-device-1",...request}};
  assert.equal(evaluatePermissionRequest(self).reason,"self-approval-prohibited");
  const approved={...input,approval:{verified:true,actorId:"operator-2",...request,expiresAt:"2030-01-01T00:03:00.000Z"}};
  assert.equal(evaluatePermissionRequest(approved).state,"ALLOW");
});

test("evaluator is deterministic and side-effect free",()=>{
  const before=JSON.stringify(base);
  const first=evaluatePermissionRequest(base);
  const second=evaluatePermissionRequest(base);
  assert.deepEqual(first,second);
  assert.equal(JSON.stringify(base),before);
});
