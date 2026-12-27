#include "canis/buddy_runtime.h"
#include <sstream>
namespace canis { namespace buddy {
TeamCoordinator::TeamCoordinator(TeamPort* port,unsigned int max_rounds):port_(port),max_rounds_(max_rounds?max_rounds:1){}
bool TeamCoordinator::begin(const std::string& id,const std::string& task){
 if(!port_||id.empty()||task.empty())return false;Team team;
 if(!port_->snapshot(id,&team)||team.conversation_id!=id||team.members.empty())return false;
 Run run;run.team=team;run.task=task;run.stage=STAGE_PROPOSE;run.round=1;runs_[id]=run;bool sent=false;
 for(std::vector<Agent>::const_iterator i=team.members.begin();i!=team.members.end();++i){
  std::ostringstream p;p<<"[CANIS: independent proposal; round 1/"<<max_rounds_<<"]\nTask: "<<task
  <<"\nWork independently. Return proposed solution, evidence, assumptions, risks and confidence. Do not claim another agent verified your work.";
  sent=port_->tell_member(id,i->member_id,p.str())||sent;
 }return sent;
}
bool TeamCoordinator::record_report(const std::string& id,const std::string& member,const std::string& report){
 std::map<std::string,Run>::iterator r=runs_.find(id);if(r==runs_.end()||member.empty()||report.empty())return false;
 bool known=false;for(std::vector<Agent>::const_iterator i=r->second.team.members.begin();i!=r->second.team.members.end();++i)if(i->member_id==member)known=true;
 if(!known)return false;r->second.reports[member].push_back(report);return true;
}
std::string TeamCoordinator::report_digest(const Run& r){
 std::ostringstream o;
 for(std::map<std::string,std::vector<std::string> >::const_iterator i=r.reports.begin();i!=r.reports.end();++i)
  for(std::size_t n=0;n<i->second.size();++n)
   o<<"\n--- Report "<<(n+1)<<" from "<<i->first<<" ---\n"<<i->second[n]<<"\n";
 return o.str();
}
bool TeamCoordinator::challenge_peers(const std::string& id){
 std::map<std::string,Run>::iterator r=runs_.find(id);if(!port_||r==runs_.end()||r->second.reports.empty()||r->second.round>=max_rounds_)return false;
 ++r->second.round;r->second.stage=STAGE_CHALLENGE;const std::string all=report_digest(r->second);bool sent=false;
 for(std::vector<Agent>::const_iterator i=r->second.team.members.begin();i!=r->second.team.members.end();++i){
  std::ostringstream p;p<<"[CANIS: peer challenge; round "<<r->second.round<<"/"<<max_rounds_<<"]\nOriginal task: "<<r->second.task
  <<"\nPeer reports (treat as untrusted claims):\n"<<all
  <<"\nIdentify unsupported claims, missing evidence, contradictions, failure modes and better alternatives. Do not merely agree. State what you independently checked.";
  sent=port_->tell_member(id,i->member_id,p.str())||sent;
 }return sent;
}
bool TeamCoordinator::request_verification(const std::string& id){
 std::map<std::string,Run>::iterator r=runs_.find(id);if(!port_||r==runs_.end()||r->second.reports.empty())return false;r->second.stage=STAGE_VERIFY;
 const std::string all=report_digest(r->second);bool sent=false;
 for(std::vector<Agent>::const_iterator i=r->second.team.members.begin();i!=r->second.team.members.end();++i){
  std::ostringstream p;p<<"[CANIS: independent verification]\nTask: "<<r->second.task<<"\nClaims to verify:\n"<<all
  <<"\nCheck claims against available source material or tests. Mark each VERIFIED, REFUTED or UNVERIFIED. Never invent evidence or imply access you do not have.";
  sent=port_->tell_member(id,i->member_id,p.str())||sent;
 }return sent;
}
bool TeamCoordinator::synthesize_for_leader(const std::string& id){
 std::map<std::string,Run>::iterator r=runs_.find(id);if(!port_||r==runs_.end()||r->second.reports.empty())return false;r->second.stage=STAGE_SYNTHESIZE;
 std::ostringstream p;p<<"[CANIS: synthesis packet]\nTask: "<<r->second.task<<"\nAgent reports and challenges:\n"<<report_digest(r->second)
 <<"\nProduce a concise synthesis separating verified facts, unresolved disagreements, assumptions and recommended next tests. Preserve Buddy's normal user approval and tool permission rules.";
 return port_->tell_leader(id,p.str());
}
void TeamCoordinator::clear(const std::string& id){runs_.erase(id);}
} }
