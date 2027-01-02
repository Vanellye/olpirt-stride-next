package org.olpirt.protectedskin.policy;
import java.util.HashSet;
import java.util.Set;
import java.util.function.LongSupplier;
/** Offline policy core. Approval objects are process-local, not cryptographic credentials. */
public final class IntentPolicyMachine {
 public enum State { DISABLED, AWAITING_USER_APPROVAL, AUTHORIZED, ACTIVE, REVOKED, FAILED }
 public enum Intent { VIEW_LOCAL_STATUS, EXPORT_DIAGNOSTIC, ENABLE_NETWORK_PATH, SEND_DATA, RECOVERY_STOP }
 public enum Decision { ALLOW_LOCAL, REQUIRE_EXPLICIT_APPROVAL, DENY, EMERGENCY_STOP }
 public static final class Approval {
  private final Intent scope; private final long generation, expiresAt, serial;
  private Approval(Intent s,long g,long e,long n){scope=s;generation=g;expiresAt=e;serial=n;}
 }
 private final LongSupplier clock; private final long lifetime; private final Set<Long> consumed=new HashSet<>();
 private State state=State.DISABLED; private Intent pending; private long generation,serial; private Approval outstanding;
 public IntentPolicyMachine(LongSupplier clock,long lifetime){
  if(clock==null||lifetime<=0)throw new IllegalArgumentException("clock and positive lifetime required");
  this.clock=clock;this.lifetime=lifetime;
 }
 public synchronized State state(){return state;}
 public synchronized long generation(){return generation;}
 public synchronized Decision request(Intent i){
  if(i==null)return Decision.DENY;
  if(i==Intent.RECOVERY_STOP){recoverStop();return Decision.EMERGENCY_STOP;}
  if(i==Intent.VIEW_LOCAL_STATUS)return Decision.ALLOW_LOCAL;
  if(state==State.FAILED||state==State.REVOKED||state==State.ACTIVE)return Decision.DENY;
  return consequential(i)?Decision.REQUIRE_EXPLICIT_APPROVAL:Decision.DENY;
 }
 private static boolean consequential(Intent i){return i==Intent.EXPORT_DIAGNOSTIC||i==Intent.ENABLE_NETWORK_PATH||i==Intent.SEND_DATA;}
 public synchronized boolean beginApproval(Intent scope){
  if(!consequential(scope)||(state!=State.DISABLED&&state!=State.REVOKED))return false;
  clear();generation++;pending=scope;state=State.AWAITING_USER_APPROVAL;return true;
 }
 public synchronized Approval recordUserApproval(boolean approved){
  if(state!=State.AWAITING_USER_APPROVAL||pending==null)return null;
  generation++;
  if(!approved){clear();state=State.DISABLED;return null;}
  long now=clock.getAsLong();
  if(now<0||Long.MAX_VALUE-now<lifetime){clear();state=State.FAILED;generation++;return null;}
  Intent scope=pending;pending=null;outstanding=new Approval(scope,generation,now+lifetime,++serial);
  state=State.AUTHORIZED;return outstanding;
 }
 /** One-time, exact-scope consumption before the monotonic expiry boundary. */
 public synchronized boolean consume(Approval a,Intent scope){
  if(a==null||scope==null||state!=State.AUTHORIZED||outstanding!=a)return false;
  long now=clock.getAsLong();
  if(a.scope!=scope||a.generation!=generation||now<0||now>=a.expiresAt){clear();state=State.DISABLED;generation++;return false;}
  if(!consumed.add(a.serial))return false;
  outstanding=null;state=State.ACTIVE;generation++;return true;
 }
 public synchronized void revoke(){clear();generation++;state=State.REVOKED;}
 public synchronized void failClosed(){clear();generation++;state=State.FAILED;}
 public synchronized void recoverStop(){clear();generation++;state=State.DISABLED;}
 public synchronized boolean mayTransmit(){return false;}
 private void clear(){pending=null;outstanding=null;}
}