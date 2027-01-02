package org.olpirt.protectedskin.policy;
/** Deterministic offline vectors; no OS APIs, sockets, or network access. */
public final class IntentPolicyHarness {
 private static int checks; private static long now;
 private static IntentPolicyMachine machine(){return new IntentPolicyMachine(()->now,10);}
 private static void check(boolean ok,String label){checks++;if(!ok)throw new AssertionError(label);}
 public static void main(String[] args){
  now=100;IntentPolicyMachine m=machine();
  check(m.state()==IntentPolicyMachine.State.DISABLED,"initial deny");
  check(m.request(IntentPolicyMachine.Intent.VIEW_LOCAL_STATUS)==IntentPolicyMachine.Decision.ALLOW_LOCAL,"local status");
  check(m.request(IntentPolicyMachine.Intent.SEND_DATA)==IntentPolicyMachine.Decision.REQUIRE_EXPLICIT_APPROVAL,"send approval");
  check(!m.beginApproval(IntentPolicyMachine.Intent.VIEW_LOCAL_STATUS),"status not approval scope");
  check(m.beginApproval(IntentPolicyMachine.Intent.EXPORT_DIAGNOSTIC),"diagnostic flow");
  IntentPolicyMachine.Approval diagnostic=m.recordUserApproval(true);
  check(diagnostic!=null,"diagnostic grant");
  check(!m.consume(diagnostic,IntentPolicyMachine.Intent.ENABLE_NETWORK_PATH),"scope mismatch");
  check(m.state()==IntentPolicyMachine.State.DISABLED,"mismatch invalidates");
  check(m.beginApproval(IntentPolicyMachine.Intent.ENABLE_NETWORK_PATH),"network flow");
  IntentPolicyMachine.Approval network=m.recordUserApproval(true);
  check(network!=null,"network grant");
  check(m.consume(network,IntentPolicyMachine.Intent.ENABLE_NETWORK_PATH),"matching consume");
  check(!m.consume(network,IntentPolicyMachine.Intent.ENABLE_NETWORK_PATH),"replay denied");
  check(!m.mayTransmit(),"core never transmits");
  m.revoke();check(m.state()==IntentPolicyMachine.State.REVOKED,"revoked");
  check(m.beginApproval(IntentPolicyMachine.Intent.SEND_DATA),"fresh grant after revoke");
  m.recordUserApproval(false);check(m.state()==IntentPolicyMachine.State.DISABLED,"denial disables");
  check(m.beginApproval(IntentPolicyMachine.Intent.SEND_DATA),"expiry flow");
  IntentPolicyMachine.Approval expiring=m.recordUserApproval(true);
  now=110;check(!m.consume(expiring,IntentPolicyMachine.Intent.SEND_DATA),"exact expiry denied");
  check(m.state()==IntentPolicyMachine.State.DISABLED,"expiry invalidates");
  check(m.beginApproval(IntentPolicyMachine.Intent.SEND_DATA),"recovery flow");
  IntentPolicyMachine.Approval stale=m.recordUserApproval(true);
  m.recoverStop();check(!m.consume(stale,IntentPolicyMachine.Intent.SEND_DATA),"recovery invalidates grant");
  check(m.state()==IntentPolicyMachine.State.DISABLED,"recovery disables");
  check(m.beginApproval(IntentPolicyMachine.Intent.SEND_DATA),"failure flow");
  m.failClosed();check(m.request(IntentPolicyMachine.Intent.SEND_DATA)==IntentPolicyMachine.Decision.DENY,"failed denies");
  check(m.request(null)==IntentPolicyMachine.Decision.DENY,"null denies");
  check(m.request(IntentPolicyMachine.Intent.RECOVERY_STOP)==IntentPolicyMachine.Decision.EMERGENCY_STOP,"emergency stop");
  System.out.println("PASS: "+checks+" deterministic policy checks");
 }
}