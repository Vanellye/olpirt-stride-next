#include "canis/buddy_runtime.h"
#include <cassert>
#include <map>
using namespace canis::buddy;
class FakePort:public TeamPort{public:Team t;std::map<std::string,std::string> sent;std::string leader;bool snapshot(const std::string&id,Team*out){if(!out||t.conversation_id!=id)return false;*out=t;return true;}bool tell_member(const std::string&,const std::string&m,const std::string&p){sent[m]=p;return true;}bool tell_leader(const std::string&,const std::string&p){leader=p;return true;}};
int main(){FakePort p;p.t.conversation_id="chat-1";p.t.members.push_back(Agent{"m1","Builder","codex","local"});p.t.members.push_back(Agent{"m2","Checker","opencode","offline"});TeamCoordinator c(&p,3);assert(c.begin("chat-1","Design an offline bridge"));assert(p.sent.size()==2);assert(c.record_report("chat-1","m1","Proposal A evidence"));assert(c.record_report("chat-1","m2","Proposal B test plan"));assert(c.challenge_peers("chat-1"));
assert(c.record_report("chat-1","m1","Challenge A contradiction check"));
assert(c.record_report("chat-1","m2","Challenge B alternative"));
assert(c.request_verification("chat-1"));
assert(c.record_report("chat-1","m1","VERIFIED: test A passed"));
assert(c.record_report("chat-1","m2","UNVERIFIED: source unavailable"));
assert(c.synthesize_for_leader("chat-1"));
assert(p.leader.find("Proposal A")!=std::string::npos);
assert(p.leader.find("Challenge A")!=std::string::npos);
assert(p.leader.find("VERIFIED: test A passed")!=std::string::npos);assert(!c.challenge_peers("missing"));c.clear("chat-1");}
