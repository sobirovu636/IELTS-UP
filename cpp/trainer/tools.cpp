// tools.cpp — input helpers, the band calculator, the essay word counter and the study plan.
// Acknowledgement: written with help from an AI assistant (Claude, by Anthropic),
// then reviewed, tested and explained by Ulugbek Sobirov.

#include <iomanip>
#include <iostream>

#include "../scoring.hpp"
#include "trainer.hpp"

using namespace std;

// ---------- Input helpers ----------

string readLine(const string& prompt) {
  cout << prompt;
  string line;
  if (!getline(cin, line)) {
    cout << "\n";
    return "q";  // input ended (for example Ctrl+D): treat it as "quit"
  }
  // Remove a Windows '\r' and surrounding spaces.
  while (!line.empty() && (line.back() == '\r' || line.back() == ' ')) line.pop_back();
  size_t start = 0;
  while (start < line.length() && line[start] == ' ') start++;
  return line.substr(start);
}

// Reads a whole number between low and high, asking again until it gets one.
int readInt(const string& prompt, int low, int high) {
  while (true) {
    string text = readLine(prompt);
    if (text == "q") return low;
    bool digits = !text.empty();
    for (size_t i = 0; i < text.length(); i++) {
      if (text[i] < '0' || text[i] > '9') digits = false;
    }
    if (digits && text.length() < 6) {
      int value = stoi(text);
      if (value >= low && value <= high) return value;
    }
    cout << "Please enter a number from " << low << " to " << high << ".\n";
  }
}

// Reads a band from 0 to 9 in half bands, e.g. 6.5. Blank skips if allowed.
double readBand(const string& prompt, bool allowSkip) {
  while (true) {
    string text = readLine(prompt);
    if (allowSkip && text.empty()) return NOT_MEASURED;
    double value = atof(text.c_str());
    bool halfBand = (value * 2 == (int)(value * 2));
    if (!text.empty() && value >= 0 && value <= 9 && halfBand) return value;
    cout << "Enter a band from 0 to 9 in steps of 0.5 (for example 6.5)" << (allowSkip ? ", or leave it blank" : "") << ".\n";
  }
}

// Prints text wrapped at `width` characters (Week 11: string length, find, substr).
void printWrapped(const string& text, int width, int indent) {
  string rest = text;
  string pad(indent, ' ');
  while ((int)rest.length() > width - indent) {
    int cut = rest.rfind(' ', width - indent);
    if (cut <= 0) cut = width - indent;
    cout << pad << rest.substr(0, cut) << "\n";
    rest = rest.substr(cut + 1);
  }
  cout << pad << rest << "\n";
}

// ---------- Overloaded functions (Week 8) ----------

void printBand(double band) {
  if (band == NOT_MEASURED) cout << "-";
  else cout << fixed << setprecision(1) << band;
}

void printBand(const string& label, double band) {
  cout << label << ": ";
  printBand(band);
  // Week 5: else-if ladder
  if (band == NOT_MEASURED) cout << "\n";
  else if (band >= 8) cout << "  (very good user)\n";
  else if (band >= 7) cout << "  (good user)\n";
  else if (band >= 6) cout << "  (competent user)\n";
  else if (band >= 5) cout << "  (modest user)\n";
  else cout << "  (limited user)\n";
}

int countWords(const string& text) {
  return ielts::countWords(text.c_str(), (int)text.length());
}

int countWords(const char* text) {
  return ielts::countWords(text, ielts::textLength(text));
}

// Builds a safe file name from a C-style string: "Ali Valiyev" -> "progress_ali_valiyev.txt" (Week 11).
void makeFileName(const char* name, char* out, int outSize) {
  const char* prefix = "progress_";
  const char* suffix = ".txt";
  int n = 0;
  for (int i = 0; prefix[i] != '\0' && n < outSize - 1; i++) out[n++] = prefix[i];
  for (int i = 0; name[i] != '\0' && n < outSize - 5; i++) {
    char c = ielts::toLowerChar(name[i]);
    if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')) out[n++] = c;
    else if (c == ' ' && n > 0 && out[n - 1] != '_') out[n++] = '_';
  }
  for (int i = 0; suffix[i] != '\0' && n < outSize - 1; i++) out[n++] = suffix[i];
  out[n] = '\0';
}

// ---------- Band calculator ----------

void bandCalculator(Student& student) {
  cout << "\nBand calculator: enter your scores from a practice test.\n";
  int listeningRaw = readInt("Listening raw score (0-40): ", 0, 40);
  int readingRaw = readInt("Reading raw score (0-40): ", 0, 40);
  double task1 = readBand("Writing Task 1 band: ");
  double task2 = readBand("Writing Task 2 band: ");
  double speaking = readBand("Speaking band: ");

  double listening = ielts::rawToBand(listeningRaw, ielts::TABLE_LISTENING);
  double reading = ielts::rawToBand(readingRaw, student.isGeneral() ? ielts::TABLE_GENERAL : ielts::TABLE_ACADEMIC);
  double writing = ielts::writingBand(task1, task2);
  double overall = ielts::overallBand(listening, reading, writing, speaking);

  cout << "\n";
  printBand("Listening", listening);
  printBand("Reading", reading);
  printBand("Writing  (Task 2 counts double)", writing);
  printBand("Speaking", speaking);
  printBand("OVERALL", overall);

  double gap = student.getTarget() - overall;
  if (gap <= 0) cout << "You reached your target of " << student.getTarget() << ". Well done!\n";
  else cout << "You are " << gap << " below your target of " << student.getTarget() << ".\n";

  student.addAttempt(listening, reading, writing, speaking);
}

// ---------- Essay word counter ----------

void wordCounter() {
  int task = readInt("\nWhich task? (1 or 2): ", 1, 2);
  int minimum = (task == 1) ? 150 : 250;  // Week 4: conditional operator
  cout << "Type or paste your answer. Finish with a line that says END.\n";

  string essay, line;
  int lines = 0;
  do {                                     // Week 6: do-while
    line = readLine("");
    if (line == "END" || line == "q") break;
    essay += line + "\n";
    lines++;
  } while (true);

  int words = countWords(essay);
  int sentences = 0;
  string longest, current;
  for (size_t i = 0; i < essay.length(); i++) {
    char c = essay[i];
    if (c == '.' || c == '!' || c == '?') sentences++;
    bool letter = (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c == '-';
    if (letter) current += c;
    else {
      if (current.length() > longest.length()) longest = current;
      current = "";
    }
  }

  cout << "\nWords: " << words << " / " << minimum << "\n";
  cout << "Sentences: " << sentences;
  if (sentences > 0) cout << "  (about " << words / sentences << " words each)";
  cout << "\nLongest word: " << (longest.empty() ? "-" : longest) << "\n";
  if (words < minimum) cout << "Too short: write at least " << minimum - words << " more words. Short answers lose marks.\n";
  else if (words > minimum * 2) cout << "Quite long. Check you can finish this in the time.\n";
  else cout << "Good length.\n";
}

// ---------- Study plan ----------

void studyPlan(const Student& student) {
  double latest[SKILLS];
  for (int s = 0; s < SKILLS; s++) latest[s] = student.latest(s);

  // Find the weakest measured skill with a pointer that walks the array (Week 13).
  const double* weakest = nullptr;
  for (const double* p = latest; p < latest + SKILLS; p++) {
    if (*p == NOT_MEASURED) continue;
    if (weakest == nullptr || *p < *weakest) weakest = p;
  }

  cout << "\nStudy plan for " << student.getName() << " (target " << fixed << setprecision(1) << student.getTarget() << ")\n\n";
  cout << left << setw(12) << "Skill" << right << setw(8) << "Now" << setw(8) << "Gap" << setw(16) << "Hours/week" << "\n";
  int totalHours = 0;
  for (int s = 0; s < SKILLS; s++) {
    cout << left << setw(12) << SKILL_NAMES[s] << right << setw(8);
    if (latest[s] == NOT_MEASURED) {
      cout << "-" << setw(8) << "?" << setw(16) << 2 << "  (take a test to measure it)\n";
      totalHours += 2;
      continue;
    }
    double gap = student.getTarget() - latest[s];
    int hours = (gap <= 0) ? 1 : (int)(gap * 4 + 0.5) + 1;  // about 4 hours a week per half band
    totalHours += hours;
    cout << latest[s] << setw(8) << (gap > 0 ? gap : 0.0) << setw(16) << hours << "\n";
  }
  cout << "\nTotal: about " << totalHours << " hours a week.\n";
  if (weakest != nullptr) {
    int index = (int)(weakest - latest);  // pointer subtraction gives the array index
    cout << "Focus first on " << SKILL_NAMES[index] << ".\n";
  }
}
