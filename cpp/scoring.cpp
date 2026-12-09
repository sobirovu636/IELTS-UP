// The website's scoring engine: wraps scoring.hpp so JavaScript can call it.
// Compiled to WebAssembly with:  npm run build:wasm
//
// JavaScript writes UTF-8 text into a shared buffer (scratch_ptr) and then
// calls these functions with offsets and lengths into that buffer.
// Acknowledgement: written with help from an AI assistant (Claude, by Anthropic),
// then reviewed, tested and explained by Ulugbek Sobirov.

#include "scoring.hpp"

static char g_scratch[64 * 1024];

#define EXPORT(name) extern "C" __attribute__((export_name(#name)))

EXPORT(scratch_ptr) char* scratch_ptr() { return g_scratch; }
EXPORT(scratch_size) int scratch_size() { return sizeof(g_scratch); }

EXPORT(word_count) int word_count(int off, int len) {
  return ielts::countWords(g_scratch + off, len);
}

EXPORT(is_correct) int is_correct(int type, int givenOff, int givenLen, int ansOff, int ansLen, int wordLimit) {
  return ielts::checkAnswer(type, g_scratch + givenOff, givenLen, g_scratch + ansOff, ansLen, wordLimit) ? 1 : 0;
}

EXPORT(raw_to_band) double raw_to_band(int raw, int table) { return ielts::rawToBand(raw, table); }
EXPORT(round_band) double round_band(double avg) { return ielts::roundBand(avg); }
EXPORT(writing_band) double writing_band(double t1, double t2) { return ielts::writingBand(t1, t2); }
EXPORT(overall_band) double overall_band(double l, double r, double w, double s) { return ielts::overallBand(l, r, w, s); }

// Writes the normalised answer at outOff and returns its length (used by the live demo page).
EXPORT(normalize_answer) int normalize_answer(int off, int len, int outOff) {
  return ielts::normalizeAnswer(g_scratch + off, len, g_scratch + outOff);
}

EXPORT(engine_version) int engine_version() { return 3; }
