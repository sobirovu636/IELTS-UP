// IELTS Up scoring engine, written in C++ and compiled to WebAssembly.
// It runs in the browser and decides whether an answer is right, turns raw
// scores into bands, rounds overall bands the IELTS way, and counts words.
//
// Built freestanding (no C++ standard library) so the .wasm stays tiny:
//   npm run build:wasm
//
// Talking to JavaScript: JS writes UTF-8 text into a shared buffer
// (scratch_ptr), then calls an exported function with offsets and lengths.

namespace ielts {

// ---------- Small string helpers ----------

struct View {
  const char* data;
  int len;

  bool empty() const { return len == 0; }
  char operator[](int i) const { return data[i]; }
  bool equals(const View& o) const {
    if (len != o.len) return false;
    for (int i = 0; i < len; i++)
      if (data[i] != o.data[i]) return false;
    return true;
  }
};

inline bool is_space(unsigned char c) { return c == ' ' || c == '\t' || c == '\n' || c == '\r' || c == '\f' || c == '\v'; }
inline char lower(char c) { return (c >= 'A' && c <= 'Z') ? char(c - 'A' + 'a') : c; }

// Fixed-size text buffer, enough for any single IELTS answer.
class Normalized {
 public:
  static const int kMax = 512;

  // lower-case, trim, collapse spaces, drop a trailing full stop and a leading article
  explicit Normalized(View in) : len_(0) {
    bool pending_space = false;
    for (int i = 0; i < in.len && len_ < kMax; i++) {
      unsigned char c = (unsigned char)in[i];
      // UTF-8 no-break space (C2 A0) counts as a space
      if (c == 0xC2 && i + 1 < in.len && (unsigned char)in[i + 1] == 0xA0) { i++; c = ' '; }
      if (is_space(c)) { pending_space = len_ > 0; continue; }
      if (pending_space && len_ < kMax) buf_[len_++] = ' ';
      pending_space = false;
      buf_[len_++] = lower((char)c);
    }
    if (len_ > 0 && buf_[len_ - 1] == '.') len_--;
    strip_article("a ");
    strip_article("an ");
    strip_article("the ");
  }

  View view() const { return View{buf_, len_}; }

 private:
  void strip_article(const char* a) {
    int n = 0;
    while (a[n]) n++;
    if (len_ < n) return;
    for (int i = 0; i < n; i++)
      if (buf_[i] != a[i]) return;
    for (int i = n; i < len_; i++) buf_[i - n] = buf_[i];
    len_ -= n;
  }

  char buf_[kMax];
  int len_;
};

int count_words(View s) {
  int words = 0;
  bool in_word = false;
  for (int i = 0; i < s.len; i++) {
    bool sp = is_space((unsigned char)s[i]);
    if (!sp && !in_word) words++;
    in_word = !sp;
  }
  return words;
}

// ---------- Question types ----------

enum class QType : int { TFNG = 0, YNNG = 1, MCQ = 2, Headings = 3, Completion = 4, Short = 5 };

// Lets students type "T", "F", "NG", "Y" or "N".
View expand_short_form(View g) {
  struct Pair { const char* from; const char* to; };
  static const Pair kMap[] = {{"t", "true"}, {"f", "false"}, {"ng", "not given"}, {"y", "yes"}, {"n", "no"}};
  for (const Pair& p : kMap) {
    int n = 0;
    while (p.from[n]) n++;
    if (View{p.from, n}.equals(g)) {
      int m = 0;
      while (p.to[m]) m++;
      return View{p.to, m};
    }
  }
  return g;
}

// answers: accepted answers separated by '\n'
bool is_correct(QType type, View given, View answers, int word_limit) {
  Normalized g(given);
  View gv = g.view();
  if (gv.empty()) return false;
  if (type == QType::TFNG || type == QType::YNNG) gv = expand_short_form(gv);
  if (word_limit > 0 && count_words(given) > word_limit) return false;

  int start = 0;
  for (int i = 0; i <= answers.len; i++) {
    if (i == answers.len || answers[i] == '\n') {
      Normalized a(View{answers.data + start, i - start});
      if (a.view().equals(gv)) return true;
      start = i + 1;
    }
  }
  return false;
}

// ---------- Band tables ----------

struct Step { int min_raw; double band; };

// Raw score out of 40 -> band. Approximate; the app always labels it as an estimate.
const Step kListening[] = {{39, 9}, {37, 8.5}, {35, 8}, {32, 7.5}, {30, 7}, {26, 6.5}, {23, 6}, {18, 5.5}, {16, 5}, {13, 4.5}, {11, 4}, {8, 3.5}, {6, 3}, {4, 2.5}};
const Step kAcademic[] = {{39, 9}, {37, 8.5}, {35, 8}, {33, 7.5}, {30, 7}, {27, 6.5}, {23, 6}, {19, 5.5}, {15, 5}, {13, 4.5}, {10, 4}, {8, 3.5}, {6, 3}, {4, 2.5}};
const Step kGeneral[] = {{40, 9}, {39, 8.5}, {37, 8}, {36, 7.5}, {34, 7}, {32, 6.5}, {30, 6}, {27, 5.5}, {23, 5}, {19, 4.5}, {15, 4}, {12, 3.5}, {9, 3}, {6, 2.5}};

template <int N>
double lookup(const Step (&table)[N], int raw) {
  for (const Step& s : table)
    if (raw >= s.min_raw) return s.band;
  return raw > 0 ? 2 : 0;
}

enum class Table : int { Listening = 0, Academic = 1, General = 2 };

double raw_to_band(int raw, Table t) {
  switch (t) {
    case Table::Listening: return lookup(kListening, raw);
    case Table::General: return lookup(kGeneral, raw);
    default: return lookup(kAcademic, raw);
  }
}

// IELTS rounding: .25 goes up to .5, .75 goes up to the next whole band.
double round_band(double avg) {
  int whole = (int)avg;
  if (avg < 0) whole = 0;
  double frac = avg - whole;
  frac = (double)(long long)(frac * 1000 + 0.5) / 1000;  // match JS toFixed(3)
  if (frac < 0.25) return whole;
  if (frac < 0.75) return whole + 0.5;
  return whole + 1;
}

}  // namespace ielts

// ---------- Exports for JavaScript ----------

static char g_scratch[64 * 1024];

#define EXPORT(name) extern "C" __attribute__((export_name(#name)))

EXPORT(scratch_ptr) char* scratch_ptr() { return g_scratch; }
EXPORT(scratch_size) int scratch_size() { return sizeof(g_scratch); }

EXPORT(word_count) int word_count(int off, int len) {
  return ielts::count_words(ielts::View{g_scratch + off, len});
}

EXPORT(is_correct) int is_correct(int type, int given_off, int given_len, int ans_off, int ans_len, int word_limit) {
  return ielts::is_correct((ielts::QType)type, ielts::View{g_scratch + given_off, given_len},
                           ielts::View{g_scratch + ans_off, ans_len}, word_limit) ? 1 : 0;
}

EXPORT(raw_to_band) double raw_to_band(int raw, int table) { return ielts::raw_to_band(raw, (ielts::Table)table); }
EXPORT(round_band) double round_band(double avg) { return ielts::round_band(avg); }

// Writing: Task 2 counts twice as much as Task 1.
EXPORT(writing_band) double writing_band(double t1, double t2) { return ielts::round_band((t1 + 2 * t2) / 3); }

EXPORT(engine_version) int engine_version() { return 1; }
