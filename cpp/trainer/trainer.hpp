// trainer.hpp — shared declarations for the IELTS Up Trainer console program.
// The program is split into modules (Week 8: modular programming):
//   main.cpp     menu and program flow
//   quiz.cpp     question bank (file input) and the reading quiz
//   student.cpp  the Student class: progress history and saving to a file
//   tools.cpp    band calculator, word counter, study plan, text helpers
// Acknowledgement: written with help from an AI assistant (Claude, by Anthropic),
// then reviewed, tested and explained by Ulugbek Sobirov.

#ifndef TRAINER_HPP
#define TRAINER_HPP

#include <string>

// ---------- Global constants (Week 3) ----------
const int MAX_QUESTIONS = 200;   // size of the question bank array
const int MAX_OPTIONS = 8;       // options per multiple-choice question
const int MAX_ANSWERS = 6;       // accepted answers per question
const int MAX_ATTEMPTS = 50;     // rows in the progress history
const int SKILLS = 4;            // listening, reading, writing, speaking
const int NUM_TYPES = 6;         // question types (see scoring.hpp)
const double NOT_MEASURED = -1;  // marks a skill that was not tested

extern const std::string SKILL_NAMES[SKILLS];
extern const std::string TYPE_NAMES[NUM_TYPES];

// ---------- Structures (Week 12) ----------
struct Question {
  std::string id;
  int type;                         // ielts::TYPE_TFNG ... ielts::TYPE_SHORT
  int difficulty;                   // 1 easy, 2 medium, 3 hard
  std::string title;
  std::string passage;
  std::string instructions;
  std::string prompt;
  std::string options[MAX_OPTIONS];
  int optionCount;
  std::string answers[MAX_ANSWERS];
  int answerCount;
  int wordLimit;                    // 0 = no limit
  std::string explanation;
};

// ---------- Classes (Week 14) ----------
class Student {
 public:
  Student(const std::string& name, double target = 6.5, bool general = false);

  // Adds one test result. Pass NOT_MEASURED for skills that were not tested.
  bool addAttempt(double listening, double reading, double writing, double speaking);

  double latest(int skill) const;        // most recent band for a skill
  double average(int skill) const;       // average of all bands for a skill
  double best(int skill) const;
  int attempts() const { return attemptCount; }
  const std::string& getName() const { return name; }
  double getTarget() const { return targetBand; }
  bool isGeneral() const { return generalTraining; }
  void setTarget(double band);

  void printHistory() const;
  bool save(const std::string& fileName) const;
  bool load(const std::string& fileName);

 private:
  std::string name;
  double targetBand;
  bool generalTraining;
  double history[MAX_ATTEMPTS][SKILLS];  // 2D array: one row per attempt (Week 10)
  int attemptCount;
};

// ---------- quiz.cpp ----------
int loadQuestions(const std::string& fileName, Question bank[], int maxCount);
int typeFromName(const std::string& name);
bool isCorrect(const Question& q, const std::string& given);
double runQuiz(const Question bank[], int count, int typeFilter = -1, int howMany = 5, bool shuffle = true);

// ---------- tools.cpp ----------
int readInt(const std::string& prompt, int low, int high);
double readBand(const std::string& prompt, bool allowSkip = false);
std::string readLine(const std::string& prompt);
void printWrapped(const std::string& text, int width = 72, int indent = 0);
void printBand(double band);                               // overloaded (Week 8)
void printBand(const std::string& label, double band);
int countWords(const std::string& text);                    // overloaded (Week 8)
int countWords(const char* text);
void bandCalculator(Student& student);
void wordCounter();
void studyPlan(const Student& student);
void makeFileName(const char* name, char* out, int outSize);

#endif
