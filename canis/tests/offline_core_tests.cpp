#include "canis/offline_bridge.h"
#include "canis/signal_lab.h"
#include "canis/entropy.h"
#include "canis/evolution_guard.h"
#include <cassert>
#include <cmath>
#include <limits>
class Verifier : public canis::evolution::IntegrityVerifier {
 public: bool verify(const canis::evolution::Proposal& p) { return p.candidate_digest=="verified-digest"; }
};
int main() {
  canis::offline::LocalBridge bridge(2);
  canis::offline::Frame a={1,1,"local.ai","hello"}, b={1,2,"signal","sample"};
  assert(bridge.publish(a) && bridge.publish(b));
  assert(!bridge.publish(b));
  canis::offline::Frame out;
  assert(bridge.receive(&out) && out.payload=="hello");
  assert(bridge.pending()==1);
  std::vector<double> wave;
  const double pi=3.14159265358979323846;
  for (int i=0;i<64;++i) wave.push_back(std::sin(2*pi*8*i/64.0));
  canis::signal::Features f=canis::signal::analyze(wave,64.0);
  assert(f.valid && std::fabs(f.dominant_hz-8.0)<0.001);
  assert(canis::signal::moving_average(wave,4).size()==61);
  std::vector<double> constant(8, 1.0e308);
  canis::signal::Features large=canis::signal::analyze(constant,8.0);
  assert(large.valid && std::isfinite(large.mean) && std::isfinite(large.rms));
  assert(large.dominant_hz==0.0 && std::fabs(large.mean/1.0e308-1.0)<1e-12);
  std::vector<double> zero(8,0.0);
  canis::signal::Features silent=canis::signal::analyze(zero,8.0);
  assert(silent.valid && silent.rms==0.0 && silent.dominant_hz==0.0);
  assert(canis::signal::moving_average(constant,4).size()==5);
  std::vector<double> invalid=wave;
  invalid[3]=std::numeric_limits<double>::infinity();
  assert(!canis::signal::analyze(invalid,64.0).valid);
  assert(canis::signal::moving_average(invalid,4).empty());
  assert(canis::signal::moving_average(wave,0).empty());
  canis::entropy::Sample test={canis::entropy::SOFTWARE_TEST,std::vector<unsigned char>(32,7),true};
  assert(!canis::entropy::suitable_for_key_material(test,32));
  canis::entropy::Sample os={canis::entropy::OS_CSPRNG,std::vector<unsigned char>(32,7),true};
  assert(canis::entropy::suitable_for_key_material(os,32));
  Verifier verifier; canis::evolution::Ledger ledger(&verifier);
  canis::evolution::Proposal p={"signal-lab","0.1","verified-digest","bounded filter improvement"};
  assert(ledger.propose(p));
  p.module="trust-anchors"; assert(!ledger.propose(p));
  p.module="memory"; p.candidate_digest="unverified"; assert(!ledger.propose(p));
  assert(ledger.proposals().size()==1);
  return 0;
}
