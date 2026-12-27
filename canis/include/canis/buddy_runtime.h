#ifndef CANIS_BUDDY_RUNTIME_H
#define CANIS_BUDDY_RUNTIME_H
#include <map>
#include <string>
#include <vector>
namespace canis { namespace buddy {
struct Agent { std::string member_id, name, backend, model; };
struct Team { std::string conversation_id, structure; std::vector<Agent> members; };
enum Stage { STAGE_PROPOSE=0, STAGE_CHALLENGE=1, STAGE_VERIFY=2, STAGE_SYNTHESIZE=3 };
class TeamPort {
 public:
  virtual ~TeamPort() {}
  virtual bool snapshot(const std::string& conversation_id, Team* out) = 0;
  // Host maps this to Buddy Team.tell -> ChatHub.sendMember -> Helper.runFor.
  virtual bool tell_member(const std::string& conversation_id,const std::string& member_id,const std::string& message)=0;
  virtual bool tell_leader(const std::string& conversation_id,const std::string& message)=0;
};
class TeamCoordinator {
 public:
  explicit TeamCoordinator(TeamPort* port,unsigned int max_rounds=3);
  bool begin(const std::string& conversation_id,const std::string& task);
  bool record_report(const std::string& conversation_id,const std::string& member_id,const std::string& report);
  bool challenge_peers(const std::string& conversation_id);
  bool request_verification(const std::string& conversation_id);
  bool synthesize_for_leader(const std::string& conversation_id);
  void clear(const std::string& conversation_id);
 private:
  struct Run { Team team; std::string task; unsigned int round; Stage stage; std::map<std::string,std::vector<std::string> > reports; Run():round(0),stage(STAGE_PROPOSE){} };
  TeamPort* port_; unsigned int max_rounds_; std::map<std::string,Run> runs_;
  static std::string report_digest(const Run& run);
};
} }
#endif
