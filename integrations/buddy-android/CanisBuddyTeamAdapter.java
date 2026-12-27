// Integration patch file for Buddy's package app.buddy.assistant.
// Copy into Buddy only after reviewing the exact upstream revision and compiling its Android variants.
package app.buddy.assistant;
import java.util.List;
/**
 * Thin adapter over Buddy's existing Team/ChatHub coordinator.
 * CorePort is supplied by the host's JNI binding to CANIS.
 * This class does not start processes, access the screen, or approve actions.
 */
final class CanisBuddyTeamAdapter {
 interface CorePort {
  void onTeamSnapshot(String conversationId,String structure,String[] memberIds,String[] names,String[] backends,String[] models);
  void onMemberDispatched(String conversationId,String memberId,String prompt);
  void onMemberCompleted(String conversationId,String memberId,String outcome,String answer);
 }
 private final CorePort core;
 CanisBuddyTeamAdapter(CorePort core){if(core==null)throw new IllegalArgumentException("CANIS core port required");this.core=core;}
 void snapshot(ChatHub hub,Sessions.Session parent){
  if(hub==null||parent==null||parent.team==null)return;List<Team.Member> members=parent.team.members;
  String[] ids=new String[members.size()],names=new String[members.size()],backends=new String[members.size()],models=new String[members.size()];
  for(int i=0;i<members.size();i++){Team.Member m=members.get(i);ids[i]=m.id;names[i]=m.name;backends[i]=m.agent;models[i]=m.model;}
  core.onTeamSnapshot(parent.id,parent.team.structure,ids,names,backends,models);
 }
 // Dispatch through Buddy's real member path; Buddy keeps control of the runner and safety checks.
 String tellMember(ChatHub hub,Sessions.Session parent,Team.Member member,String prompt){
  if(hub==null||parent==null||member==null||prompt==null||prompt.isEmpty())return "Invalid CANIS member dispatch";
  String error=Team.tell(hub,parent,member,"CANIS",prompt,null);if(error==null)core.onMemberDispatched(parent.id,member.id,prompt);return error;
 }
 // Call once from the existing member-completion hook next to Team.reported(this, session).
 void memberCompleted(Sessions.Session s){
  if(s==null||s.parent.isEmpty()||s.member.isEmpty())return;
  core.onMemberCompleted(s.parent,s.member,s.outcome==null?"completed":s.outcome,lastAnswer(s));
 }
 private static String lastAnswer(Sessions.Session s){
  synchronized(s.messages){for(int i=s.messages.size()-1;i>=0;i--){Sessions.Msg m=s.messages.get(i);if(m.kind==Kind.BUDDY&&m.text!=null)return m.text;}}
  return "";
 }
}
