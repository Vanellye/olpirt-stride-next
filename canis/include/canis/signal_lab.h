#ifndef CANIS_SIGNAL_LAB_H
#define CANIS_SIGNAL_LAB_H
#include <cstddef>
#include <vector>
namespace canis { namespace signal {
struct Features { double mean; double rms; double dominant_hz; std::size_t zero_crossings; bool valid; };
Features analyze(const std::vector<double>& samples, double sample_rate_hz);
std::vector<double> moving_average(const std::vector<double>& samples, std::size_t window);
} }
#endif
