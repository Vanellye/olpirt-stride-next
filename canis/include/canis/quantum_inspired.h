#ifndef CANIS_QUANTUM_INSPIRED_H
#define CANIS_QUANTUM_INSPIRED_H
#include <cstddef>
#include <vector>
namespace canis { namespace optimization {
struct Candidate { double score; std::size_t index; };
std::vector<Candidate> rank_candidates(const std::vector<double>& scores,
                                       std::size_t limit);
} }
#endif
