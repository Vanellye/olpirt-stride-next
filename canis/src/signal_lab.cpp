#include "canis/signal_lab.h"
#include <cmath>
#include <limits>
namespace canis { namespace signal {
Features analyze(const std::vector<double>& x, double rate) {
  Features f = {0.0, 0.0, 0.0, 0, false};
  if (x.size() < 2 || x.size() > 4096 || !(rate > 0.0) ||
      !std::isfinite(rate)) return f;
  double energy = 0.0;
  for (std::size_t i=0;i<x.size();++i) {
    if (!std::isfinite(x[i])) return f;
    f.mean += x[i]; energy += x[i]*x[i];
    if (i && ((x[i-1] < 0.0 && x[i] >= 0.0) ||
              (x[i-1] >= 0.0 && x[i] < 0.0))) ++f.zero_crossings;
  }
  f.mean /= static_cast<double>(x.size());
  f.rms = std::sqrt(energy/static_cast<double>(x.size()));
  double best = -1.0;
  const double pi = 3.14159265358979323846;
  for (std::size_t k=1;k<=x.size()/2;++k) {
    double re=0.0, im=0.0;
    for (std::size_t n=0;n<x.size();++n) {
      const double a=2.0*pi*static_cast<double>(k*n)/static_cast<double>(x.size());
      re += x[n]*std::cos(a); im -= x[n]*std::sin(a);
    }
    const double power=re*re+im*im;
    if (power>best) { best=power; f.dominant_hz=rate*static_cast<double>(k)/static_cast<double>(x.size()); }
  }
  f.valid=true; return f;
}
std::vector<double> moving_average(const std::vector<double>& x, std::size_t w) {
  std::vector<double> out;
  if (!w || w>x.size()) return out;
  double sum=0.0;
  for (std::size_t i=0;i<x.size();++i) {
    sum+=x[i]; if (i>=w) sum-=x[i-w];
    if (i+1>=w) out.push_back(sum/static_cast<double>(w));
  }
  return out;
}
} }
