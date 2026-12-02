#ifndef CANIS_QUANTUM_INSPIRED_H
#define CANIS_QUANTUM_INSPIRED_H

#include <cstddef>
#include <vector>

namespace canis {
namespace optimization {

// Deterministic, classical candidate sampler. This is quantum-inspired only:
// it does not execute quantum circuits or require quantum hardware.
struct Candidate {
  double score;
  std::size_t index;
};

// Ranks finite scores from best to worst, breaking ties by original index.
// Invalid/non-finite values are ignored. The caller retains ownership of scores.
std::vector<Candidate> rank_candidates(const std::vector<double>& scores,
                                       std::size_t limit);

} // namespace optimization
} // namespace canis

#endif
