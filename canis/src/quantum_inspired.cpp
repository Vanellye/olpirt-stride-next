#include "canis/quantum_inspired.h"

#include <algorithm>
#include <cmath>

namespace canis {
namespace optimization {

std::vector<Candidate> rank_candidates(const std::vector<double>& scores,
                                       std::size_t limit) {
  std::vector<Candidate> ranked;
  if (limit == 0 || scores.empty()) return ranked;

  ranked.reserve(scores.size());
  for (std::size_t i = 0; i < scores.size(); ++i) {
    if (std::isfinite(scores[i])) {
      Candidate candidate = {scores[i], i};
      ranked.push_back(candidate);
    }
  }

  std::sort(ranked.begin(), ranked.end(),
            [](const Candidate& lhs, const Candidate& rhs) {
              if (lhs.score != rhs.score) return lhs.score > rhs.score;
              return lhs.index < rhs.index;
            });
  if (ranked.size() > limit) ranked.resize(limit);
  return ranked;
}

} // namespace optimization
} // namespace canis
