// tests.cpp — automatic tests for IELTS Up Trainer. Run with:  make test
// Each line shows the test, what we expected, what we got, and PASS or FAIL.
// Acknowledgement: written with help from an AI assistant (Claude, by Anthropic),
// then reviewed, tested and explained by Ulugbek Sobirov.

#include <cstdio>
#include <iomanip>
#include <iostream>
#include <sstream>

#include "../scoring.hpp"
#include "trainer.hpp"

using namespace std;

static int passed = 0, failed = 0;

static string show(double v) { ostringstream s; s << v; return s.str(); }
static string show(bool v) { return v ? "true" : "false"; }
static string show(int v) { return to_string(v); }
static string show(const string& v) { return "\"" + v + "\""; }

template <typename T>
static void check(const string& name, T expected, T actual) {
  bool ok = (expected == actual);
  (ok ? passed : failed)++;
  cout << (ok ? "PASS  " : "FAIL  ") << left << setw(52) << name << " expected " << setw(10) << show(expected) << " got " << show(actual) << "\n";
}

static Question makeQ(int type, const string& answer, int limit = 0) {
  Question q;
  q.type = type;
  q.answers[0] = answer;
  q.answerCount = 1;
  q.wordLimit = limit;
  q.optionCount = 0;
  return q;
}

int main() {
  cout << "== Answer checking ==\n";
  Question lib = makeQ(ielts::TYPE_COMPLETION, "library", 1);
  check("exact answer", true, isCorrect(lib, "library"));
  Question lib2 = makeQ(ielts::TYPE_COMPLETION, "library", 2);
  check("capitals, spaces, article and full stop", true, isCorrect(lib2, "  The LIBRARY. "));
  check("\"the library\" breaks a ONE WORD limit", false, isCorrect(lib, "the library"));
  check("wrong answer", false, isCorrect(lib, "museum"));
  check("blank answer", false, isCorrect(lib, ""));
  check("over the word limit", false, isCorrect(lib, "the city library"));
  Question tf = makeQ(ielts::TYPE_TFNG, "NOT GIVEN");
  check("TFNG short form NG", true, isCorrect(tf, "ng"));
  check("TFNG full form", true, isCorrect(tf, "Not Given"));
  check("TFNG wrong", false, isCorrect(tf, "false"));
  Question two = makeQ(ielts::TYPE_COMPLETION, "half-price", 2);
  two.answers[1] = "half price";
  two.answerCount = 2;
  check("second accepted answer", true, isCorrect(two, "half price"));

  cout << "\n== Band tables ==\n";
  check("Listening 40/40", 9.0, ielts::rawToBand(40, ielts::TABLE_LISTENING));
  check("Listening 30/40", 7.0, ielts::rawToBand(30, ielts::TABLE_LISTENING));
  check("Listening 29/40", 6.5, ielts::rawToBand(29, ielts::TABLE_LISTENING));
  check("Academic reading 23/40", 6.0, ielts::rawToBand(23, ielts::TABLE_ACADEMIC));
  check("General reading 23/40", 5.0, ielts::rawToBand(23, ielts::TABLE_GENERAL));
  check("Raw score 1/40", 2.0, ielts::rawToBand(1, ielts::TABLE_ACADEMIC));
  check("Raw score 0/40", 0.0, ielts::rawToBand(0, ielts::TABLE_ACADEMIC));

  cout << "\n== IELTS rounding ==\n";
  check("6.125 rounds down to 6.0", 6.0, ielts::roundBand(6.125));
  check("6.25 rounds up to 6.5", 6.5, ielts::roundBand(6.25));
  check("6.625 rounds down to 6.5", 6.5, ielts::roundBand(6.625));
  check("6.75 rounds up to 7.0", 7.0, ielts::roundBand(6.75));
  check("Overall 6, 6.5, 5.5, 7 = 6.5", 6.5, ielts::overallBand(6, 6.5, 5.5, 7));
  check("Writing T1 6, T2 7 = 6.5", 6.5, ielts::writingBand(6, 7));
  check("Writing T1 7, T2 6 = 6.5", 6.5, ielts::writingBand(7, 6));

  cout << "\n== Words and strings ==\n";
  check("countWords(string)", 4, countWords(string("  four little  words here ")));
  check("countWords(C string)", 3, countWords("one\ntwo\tthree"));
  check("countWords(empty)", 0, countWords(""));
  char file[80];
  makeFileName("Ali Valiyev", file, sizeof(file));
  check("file name from student name", string("progress_ali_valiyev.txt"), string(file));

  cout << "\n== Files and the Student class ==\n";
  static Question bank[MAX_QUESTIONS];
  int n = loadQuestions("data/questions.txt", bank, MAX_QUESTIONS);
  check("questions loaded from file", 18, n);
  check("first question type is TFNG", ielts::TYPE_TFNG, bank[0].type);
  check("missing file returns -1", -1, loadQuestions("data/no-such-file.txt", bank, MAX_QUESTIONS));
  int allRight = 0;
  for (int i = 0; i < n; i++) allRight += isCorrect(bank[i], bank[i].answers[0]) ? 1 : 0;
  check("every bank answer marks as correct", n, allRight);

  Student s("Test Student", 7.0);
  s.addAttempt(NOT_MEASURED, 5.5, NOT_MEASURED, NOT_MEASURED);
  s.addAttempt(7, 6.5, 6.5, 6);
  check("latest reading band", 6.5, s.latest(1));
  check("average reading band", 6.0, s.average(1));
  check("unmeasured skill is skipped", 7.0, s.average(0));
  s.save("progress_test_tmp.txt");
  Student loaded("x");
  loaded.load("progress_test_tmp.txt");
  check("save then load keeps attempts", 2, loaded.attempts());
  check("save then load keeps target", 7.0, loaded.getTarget());
  remove("progress_test_tmp.txt");
  s.setTarget(12);
  check("invalid target is rejected", 7.0, s.getTarget());

  cout << "\n" << passed << " passed, " << failed << " failed\n";
  return failed == 0 ? 0 : 1;
}
