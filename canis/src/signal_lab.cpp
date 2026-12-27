#include "canis/signal_lab.h"
#include <algorithm>
#include <cmath>
#include <limits>
namespace canis { namespace signal {
Features analyze(const std::vector<double>& x, double rate) {
  Features f = {0.0, 0.0, 0.0, 0, false};
  if (x.size() < 2 || x.size() > 4096 || !(rate > 0.0) ||
      !std::isfinite(rate)) return f;

  // Normalize before accumulation and spectral analysis. Finite input values can
  // still overflow when squared or summed at their original magnitude.
  double scale = 0.0;
  for (std::size_t i=0; i<x.size(); ++i) {
    if (!std::isfinite(x[i])) return f;
    scale = std::max(scale, std::fabs(x[i]));
    if (i && ((x[i-1] < 0.0 && x[i] >= 0.0) ||
              (x[i-1] >= 0.0 && x[i] < 0.0))) ++f.zero_crossings;
  }

  if (scale == 0.0) {
    f.valid = true;
    return f;
  }

  double normalized_sum = 0.0;
  double normalized_energy = 0.0;
  for (std::size_t i=0; i<x.size(); ++i) {
    const double sample = x[i] / scale;
    normalized_sum += sample;
    normalized_energy += sample * sample;
  }
  const double count = static_cast<double>(x.size());
  const double normalized_mean = normalized_sum / count;
  f.mean = scale * normalized_mean;
  f.rms = scale * std::sqrt(normalized_energy / count);
  if (!std::isfinite(f.mean) || !std::isfinite(f.rms)) return Features{0.0, 0.0, 0.0, 0, false};

  double best = 0.0;
  const double pi = 3.14159265358979323846;
  for (std::size_t k=1; k<=x.size()/2; ++k) {
    double re=0.0, im=0.0;
    for (std::size_t n=0; n<x.size(); ++n) {
      const double a=2.0*pi*static_cast<double>(k*n)/count;
      const double centered = x[n] / scale - normalized_mean;
      re += centered * std::cos(a);
      im -= centered * std::sin(a);
    }
    const double power=re*re+im*im;
    if (power>best) {
      best=power;
      f.dominant_hz=rate*static_cast<double>(k)/count;
    }
  }
  f.valid=true;
  return f;
}

std::vector<double> moving_average(const std::vector<double>& x, std::size_t w) {
  std::vector<double> out;
  if (!w || w>x.size() || x.size()>4096) return out;
  double scale = 0.0;
  for (std::size_t i=0; i<x.size(); ++i) {
    if (!std::isfinite(x[i])) return out;
    scale = std::max(scale, std::fabs(x[i]));
  }
  if (scale == 0.0) return std::vector<double>(x.size()-w+1, 0.0);

  double sum=0.0;
  for (std::size_t i=0; i<x.size(); ++i) {
    sum += x[i] / scale;
    if (i>=w) sum -= x[i-w] / scale;
    if (i+1>=w) out.push_back(scale * (sum/static_cast<double>(w)));
  }
  return out;
}
} }
