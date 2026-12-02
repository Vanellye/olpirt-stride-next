#include "canis/quantum_inspired.h"

#include <cassert>
#include <cmath>
#include <limits>
#include <vector>

int main() {
  const std::vector<double> scores = {
      0.25, 0.9, 0.9, -0.1, std::numeric_limits<double>::quiet_NaN(),
      std::numeric_limits<double>::infinity()};
  const std::vector<canis::optimization::Candidate> ranked =
      canis::optimization::rank_candidates(scores, 3);
  assert(ranked.size() == 3);
  assert(ranked[0].index == 1 && ranked[0].score == 0.9);
  assert(ranked[1].index == 2 && ranked[1].score == 0.9);
  assert(ranked[2].index == 0 && ranked[2].score == 0.25);
  assert(canis::optimization::rank_candidates(scores, 0).empty());
  assert(canis::optimization::rank_candidates(
      std::vector<double>(), 5).empty());
  return 0;
}
