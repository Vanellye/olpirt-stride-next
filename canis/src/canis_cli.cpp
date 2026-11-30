#include "canis/canis_core.h"
#include <iostream>
#include <string>

int main(int argc, char** argv) {
  const std::string command = argc > 1 ? argv[1] : "--self-check";
  if (command == "--help" || command == "help") {
    std::cout << "CANIS Executive Engineer\n"
                 "Usage: canis [--self-check]\n"
                 "Runs deterministic, offline core checks only.\n";
    return 0;
  }
  if (command != "--self-check" && command != "validate") {
    std::cerr << "Unknown command: " << command << "\n";
    return 2;
  }
  const canis::Observation sample = {
    canis::SIGNAL_ACTIVITY, 0.0, 1, true
  };
  if (!canis::observation_is_usable(sample)) {
    std::cerr << "{\"status\":\"fail\",\"check\":\"core-observation\"}\n";
    return 1;
  }
  std::cout << "{\"status\":\"pass\",\"engine\":\"CANIS\","
               "\"check\":\"core-observation\","
               "\"signal\":\"" << canis::signal_name(sample.kind)
            << "\",\"execution\":\"offline-self-check\"}\n";
  return 0;
}
