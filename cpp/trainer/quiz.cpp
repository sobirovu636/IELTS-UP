// quiz.cpp — loads the question bank from a text file and runs a reading quiz.
// Acknowledgement: written with help from an AI assistant (Claude, by Anthropic),
// then reviewed, tested and explained by Ulugbek Sobirov.

#include <cstdlib>
#include <fstream>
#include <iomanip>
#include <iostream>

#include "../scoring.hpp"
#include "trainer.hpp"

using namespace std;

const string TYPE_NAMES[NUM_TYPES] = {"True/False/Not Given", "Yes/No/Not Given", "Multiple choice",
                                      "Matching headings", "Sentence completion", "Short answer"};

// "tfng" -> ielts::TYPE_TFNG, or -1 if unknown.
int typeFromName(const string& name) {
  const string codes[NUM_TYPES] = {"tfng", "ynng", "mcq", "headings", "completion", "short"};
  for (int i = 0; i < NUM_TYPES; i++) {
    if (codes[i] == name) return i;
  }
  return -1;
}

// Reads questions.txt (Week 12: ifstream). Each line is key=value; "end" closes a question.
// Returns how many questions were loaded into the bank array.
int loadQuestions(const string& fileName, Question bank[], int maxCount) {
  ifstream in(fileName);
  if (!in) return -1;

  int count = 0;
  Question q;
  q.optionCount = 0;
  q.answerCount = 0;
  string line;
  while (getline(in, line) && count < maxCount) {
    if (line.empty() || line[0] == '#') continue;      // skip blanks and comments
    if (line == "end") {
      if (q.answerCount > 0 && q.type >= 0) bank[count++] = q;
      q = Question();                                  // start a fresh question
      q.optionCount = 0;
      q.answerCount = 0;
      continue;
    }
    size_t eq = line.find('=');                        // Week 11: find and substr
    if (eq == string::npos) continue;
    string key = line.substr(0, eq);
    string value = line.substr(eq + 1);

    if (key == "id") q.id = value;
    else if (key == "type") q.type = typeFromName(value);
    else if (key == "difficulty") q.difficulty = atoi(value.c_str());
    else if (key == "title") q.title = value;
    else if (key == "passage") q.passage = value;
    else if (key == "instructions") q.instructions = value;
    else if (key == "prompt") q.prompt = value;
    else if (key == "option" && q.optionCount < MAX_OPTIONS) q.options[q.optionCount++] = value;
    else if (key == "answer" && q.answerCount < MAX_ANSWERS) q.answers[q.answerCount++] = value;
    else if (key == "limit") q.wordLimit = atoi(value.c_str());
    else if (key == "explain") q.explanation = value;
  }
  in.close();
  return count;
}

// Uses the shared C++ scoring rules (the same code the website runs).
bool isCorrect(const Question& q, const string& given) {
  string accepted;
  for (int i = 0; i < q.answerCount; i++) {
    if (i > 0) accepted += '\n';
    accepted += q.answers[i];
  }
  return ielts::checkAnswer(q.type, given.c_str(), (int)given.length(), accepted.c_str(), (int)accepted.length(), q.wordLimit);
}

// Swaps two ints through pointers (Week 13).
static void swapInts(int* a, int* b) {
  int t = *a;
  *a = *b;
  *b = t;
}

// Fisher-Yates shuffle of an index array, using pointer arithmetic.
static void shuffleOrder(int* order, int n) {
  for (int i = n - 1; i > 0; i--) {
    int j = rand() % (i + 1);
    swapInts(order + i, order + j);
  }
}

static void showQuestion(const Question& q, int number, int total) {
  cout << "\n------------------------------------------------------------\n";
  cout << "Question " << number << " of " << total << "  [" << TYPE_NAMES[q.type] << "]\n";
  cout << "Passage: " << q.title << "\n\n";
  printWrapped(q.passage, 72, 2);
  cout << "\n";
  printWrapped(q.instructions);
  cout << "\n> ";
  printWrapped(q.prompt);
  for (int i = 0; i < q.optionCount; i++) cout << "    " << q.options[i] << "\n";
}

// Runs a quiz and returns the estimated reading band, or NOT_MEASURED if nothing was answered.
// typeFilter -1 means all types. Default arguments are declared in trainer.hpp (Week 8).
double runQuiz(const Question bank[], int count, int typeFilter, int howMany, bool shuffle) {
  // 1. Collect the questions that match the filter (Week 9: arrays).
  int order[MAX_QUESTIONS];
  int n = 0;
  for (int i = 0; i < count; i++) {
    if (typeFilter == -1 || bank[i].type == typeFilter) order[n++] = i;
  }
  if (n == 0) {
    cout << "No questions of that type yet.\n";
    return NOT_MEASURED;
  }
  if (shuffle) shuffleOrder(order, n);
  if (howMany > n) howMany = n;

  // 2. results[type][0] = correct, results[type][1] = attempted (Week 10: 2D array).
  int results[NUM_TYPES][2] = {};
  int correct = 0, attempted = 0;

  cout << "\nType your answer and press Enter. Leave it blank to skip, or type q to stop.\n";
  for (int k = 0; k < howMany; k++) {
    const Question& q = bank[order[k]];
    showQuestion(q, k + 1, howMany);
    string answer = readLine("Your answer: ");

    if (answer == "q" || answer == "Q") break;         // Week 6: break
    if (answer.empty()) {
      cout << "Skipped. The answer was: " << q.answers[0] << "\n";
      continue;                                          // Week 6: continue
    }

    attempted++;
    results[q.type][1]++;
    if (isCorrect(q, answer)) {
      correct++;
      results[q.type][0]++;
      cout << "Correct!\n";
    } else {
      cout << "Not quite. The answer is: " << q.answers[0] << "\n";
    }
    cout << "Why: ";
    printWrapped(q.explanation);
  }

  // 3. Results.
  cout << "\n============================================================\n";
  if (attempted == 0) {
    cout << "No answers given, so there is no score this time.\n";
    return NOT_MEASURED;
  }
  double percent = 100.0 * correct / attempted;
  int scaled = (int)(percent / 100 * 40 + 0.5);          // scale to the 40-question test
  double band = ielts::rawToBand(scaled, ielts::TABLE_ACADEMIC);

  cout << "Score: " << correct << " / " << attempted << "  (" << fixed << setprecision(0) << percent << "%)\n";
  printBand("Estimated reading band", band);

  cout << "\n" << left << setw(24) << "Question type" << right << setw(10) << "Correct" << setw(10) << "Tried" << "\n";
  int weakest = -1;
  double weakestRate = 2;
  for (int t = 0; t < NUM_TYPES; t++) {
    if (results[t][1] == 0) continue;
    cout << left << setw(24) << TYPE_NAMES[t] << right << setw(10) << results[t][0] << setw(10) << results[t][1] << "\n";
    double rate = (double)results[t][0] / results[t][1];
    if (rate < weakestRate) {
      weakestRate = rate;
      weakest = t;
    }
  }
  if (weakest != -1 && weakestRate < 1) cout << "\nPractise more: " << TYPE_NAMES[weakest] << "\n";
  cout << setprecision(1);
  return band;
}
