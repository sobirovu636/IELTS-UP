// scoring.hpp — the IELTS Up scoring rules, shared by:
//   1. the website (compiled to WebAssembly by cpp/scoring.cpp), and
//   2. the console program "IELTS Up Trainer" (cpp/trainer/main.cpp).
//
// It uses no standard library on purpose, so it can run inside a web browser.
// Everything here is plain C++: constants, arrays, loops, functions,
// pointers, C-style strings and a struct.
// Acknowledgement: written with help from an AI assistant (Claude, by Anthropic),
// then reviewed, tested and explained by Ulugbek Sobirov.

#ifndef IELTS_SCORING_HPP
#define IELTS_SCORING_HPP

namespace ielts {

// ---------- Constants (Week 3) ----------

// Question types. The numbers must match the order used by the website.
const int TYPE_TFNG = 0;        // True / False / Not Given
const int TYPE_YNNG = 1;        // Yes / No / Not Given
const int TYPE_MCQ = 2;         // Multiple choice
const int TYPE_HEADINGS = 3;    // Matching headings
const int TYPE_COMPLETION = 4;  // Sentence completion
const int TYPE_SHORT = 5;       // Short answer

// Band tables.
const int TABLE_LISTENING = 0;
const int TABLE_ACADEMIC = 1;
const int TABLE_GENERAL = 2;

const int MAX_ANSWER = 512;     // longest answer we look at, in characters

// ---------- Character helpers (Weeks 4 and 5) ----------

inline bool isSpaceChar(char c) {
  return c == ' ' || c == '\t' || c == '\n' || c == '\r' || c == '\f' || c == '\v';
}

inline char toLowerChar(char c) {
  if (c >= 'A' && c <= 'Z') return c - 'A' + 'a';
  return c;
}

// Length of a C-style string (Week 11).
inline int textLength(const char* s) {
  int n = 0;
  while (s[n] != '\0') n++;
  return n;
}

// ---------- Words (Week 6: loops) ----------

// Counts words: a word is a run of characters that are not spaces.
inline int countWords(const char* text, int len) {
  int words = 0;
  bool inWord = false;
  for (int i = 0; i < len; i++) {
    bool space = isSpaceChar(text[i]);
    if (!space && !inWord) words++;
    inWord = !space;
  }
  return words;
}

// Same text, character by character?
inline bool sameText(const char* a, int aLen, const char* b, int bLen) {
  if (aLen != bLen) return false;
  for (int i = 0; i < aLen; i++) {
    if (a[i] != b[i]) return false;
  }
  return true;
}

// Does the text start with this prefix?
inline bool startsWith(const char* text, int len, const char* prefix) {
  int p = textLength(prefix);
  return len >= p && sameText(text, p, prefix, p);
}

// ---------- Normalising an answer (Weeks 6, 11 and 13) ----------

// Makes answers comparable: lower case, no extra spaces, no full stop at the
// end, and no "a", "an" or "the" at the start. "  The Library. " -> "library".
// Writes into out (an array of at least MAX_ANSWER chars) and returns the length.
inline int normalizeAnswer(const char* in, int len, char* out) {
  int n = 0;
  bool pendingSpace = false;
  for (int i = 0; i < len && n < MAX_ANSWER; i++) {
    char c = in[i];
    // A UTF-8 no-break space is two bytes: 0xC2 0xA0. Treat it as a space.
    if ((unsigned char)c == 0xC2 && i + 1 < len && (unsigned char)in[i + 1] == 0xA0) {
      i++;
      c = ' ';
    }
    if (isSpaceChar(c)) {
      pendingSpace = (n > 0);
      continue;
    }
    if (pendingSpace && n < MAX_ANSWER) out[n++] = ' ';
    pendingSpace = false;
    out[n++] = toLowerChar(c);
  }
  if (n > 0 && out[n - 1] == '.') n--;

  const char* articles[] = {"a ", "an ", "the "};
  for (int k = 0; k < 3; k++) {
    if (startsWith(out, n, articles[k])) {
      int cut = textLength(articles[k]);
      // Pointer arithmetic: shift everything left by `cut` characters.
      char* dst = out;
      const char* src = out + cut;
      for (int i = cut; i < n; i++) *dst++ = *src++;
      n -= cut;
    }
  }
  return n;
}

// Students may type T, F, NG, Y or N. Changes `text` and `len` (pass by reference, Week 8).
inline void expandShortForm(const char*& text, int& len) {
  const char* shortForms[] = {"t", "f", "ng", "y", "n"};
  const char* longForms[] = {"true", "false", "not given", "yes", "no"};
  for (int i = 0; i < 5; i++) {
    if (sameText(text, len, shortForms[i], textLength(shortForms[i]))) {
      text = longForms[i];
      len = textLength(longForms[i]);
      return;
    }
  }
}

// ---------- Checking an answer (Weeks 5, 6, 9) ----------

// answers holds every accepted answer, separated by '\n'.
// wordLimit 0 means no limit ("NO MORE THAN TWO WORDS" -> 2).
inline bool checkAnswer(int type, const char* given, int givenLen, const char* answers, int answersLen, int wordLimit) {
  char g[MAX_ANSWER];
  int gLen = normalizeAnswer(given, givenLen, g);
  if (gLen == 0) return false;

  const char* guess = g;
  if (type == TYPE_TFNG || type == TYPE_YNNG) expandShortForm(guess, gLen);

  if (wordLimit > 0 && countWords(given, givenLen) > wordLimit) return false;

  // Walk through the accepted answers one line at a time.
  int start = 0;
  for (int i = 0; i <= answersLen; i++) {
    if (i == answersLen || answers[i] == '\n') {
      char a[MAX_ANSWER];
      int aLen = normalizeAnswer(answers + start, i - start, a);
      if (sameText(a, aLen, guess, gLen)) return true;
      start = i + 1;
    }
  }
  return false;
}

// ---------- Band tables (Weeks 9 and 12: arrays of structs) ----------

struct BandStep {
  int minRaw;   // lowest raw score (out of 40) for this band
  double band;
};

const BandStep LISTENING_TABLE[] = {{39, 9}, {37, 8.5}, {35, 8}, {32, 7.5}, {30, 7}, {26, 6.5}, {23, 6}, {18, 5.5}, {16, 5}, {13, 4.5}, {11, 4}, {8, 3.5}, {6, 3}, {4, 2.5}};
const BandStep ACADEMIC_TABLE[] = {{39, 9}, {37, 8.5}, {35, 8}, {33, 7.5}, {30, 7}, {27, 6.5}, {23, 6}, {19, 5.5}, {15, 5}, {13, 4.5}, {10, 4}, {8, 3.5}, {6, 3}, {4, 2.5}};
const BandStep GENERAL_TABLE[] = {{40, 9}, {39, 8.5}, {37, 8}, {36, 7.5}, {34, 7}, {32, 6.5}, {30, 6}, {27, 5.5}, {23, 5}, {19, 4.5}, {15, 4}, {12, 3.5}, {9, 3}, {6, 2.5}};
const int TABLE_ROWS = 14;

// Takes a pointer to the first row of a table (Week 13: pointers and arrays).
inline double lookupBand(const BandStep* table, int rows, int raw) {
  for (int i = 0; i < rows; i++) {
    if (raw >= table[i].minRaw) return table[i].band;
  }
  return raw > 0 ? 2 : 0;
}

// Raw score out of 40 -> band estimate (Week 5: switch).
inline double rawToBand(int raw, int table) {
  switch (table) {
    case TABLE_LISTENING: return lookupBand(LISTENING_TABLE, TABLE_ROWS, raw);
    case TABLE_GENERAL: return lookupBand(GENERAL_TABLE, TABLE_ROWS, raw);
    default: return lookupBand(ACADEMIC_TABLE, TABLE_ROWS, raw);
  }
}

// IELTS rounding of an average: .25 rounds up to .5 and .75 rounds up to the
// next whole band. Everything else goes down to the nearest half band.
inline double roundBand(double average) {
  if (average < 0) average = 0;
  int whole = (int)average;
  double fraction = average - whole;
  fraction = (double)(long long)(fraction * 1000 + 0.5) / 1000;  // avoid tiny float errors
  if (fraction < 0.25) return whole;
  if (fraction < 0.75) return whole + 0.5;
  return whole + 1;
}

// Writing: Task 2 counts twice as much as Task 1.
inline double writingBand(double task1, double task2) {
  return roundBand((task1 + 2 * task2) / 3);
}

// Overall band from the four skills.
inline double overallBand(double listening, double reading, double writing, double speaking) {
  return roundBand((listening + reading + writing + speaking) / 4);
}

}  // namespace ielts

#endif
