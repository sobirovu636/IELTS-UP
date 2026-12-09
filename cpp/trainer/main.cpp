// IELTS Up Trainer — a console program that helps students prepare for IELTS.
//
// It loads a bank of reading questions from a file, runs quizzes, marks the
// answers with the same C++ scoring rules as the IELTS Up website, turns
// scores into IELTS bands, keeps each student's progress in a file, and
// builds a weekly study plan.
//
// Build:  make            (or: g++ -std=c++17 -Wall -o trainer main.cpp quiz.cpp student.cpp tools.cpp)
// Run:    ./trainer
// Acknowledgement: written with help from an AI assistant (Claude, by Anthropic),
// then reviewed, tested and explained by Ulugbek Sobirov.

#include <cstdlib>
#include <ctime>
#include <iostream>

#include "../scoring.hpp"
#include "trainer.hpp"

using namespace std;

static Question bank[MAX_QUESTIONS];  // global array: lives for the whole program (Week 8: scope)

void printMenu() {
  cout << "\n================ IELTS Up Trainer ================\n";
  cout << "  1. Reading quiz (all question types)\n";
  cout << "  2. Reading quiz (choose a question type)\n";
  cout << "  3. Band calculator for a full practice test\n";
  cout << "  4. Essay word counter\n";
  cout << "  5. My progress\n";
  cout << "  6. My study plan\n";
  cout << "  7. Change my target band\n";
  cout << "  0. Save and exit\n";
}

int main(int argc, char* argv[]) {
  // Optional arguments: a different question file, and --no-shuffle for repeatable tests.
  string questionFile = "data/questions.txt";
  bool shuffle = true;
  for (int i = 1; i < argc; i++) {
    string arg = argv[i];
    if (arg == "--no-shuffle") shuffle = false;
    else questionFile = arg;
  }
  srand((unsigned)time(nullptr));

  cout << "Welcome to IELTS Up Trainer!\n";
  int count = loadQuestions(questionFile, bank, MAX_QUESTIONS);
  if (count <= 0) {
    cout << "Could not load questions from " << questionFile << ". Run the program from the cpp/trainer folder.\n";
    return 1;
  }
  cout << "Loaded " << count << " questions.\n";

  string name = readLine("What is your name? ");
  if (name.empty() || name == "q") name = "Student";

  char fileName[80];
  makeFileName(name.c_str(), fileName, sizeof(fileName));

  Student student(name);
  if (student.load(fileName)) {
    cout << "Welcome back, " << name << ". You have " << student.attempts() << " saved results.\n";
  } else {
    cout << "Nice to meet you, " << name << ".\n";
    string module = readLine("Academic or General Training? (a/g): ");
    student = Student(name, 6.5, module == "g" || module == "G");
    student.setTarget(readBand("What band do you need? (for example 6.5): "));
  }

  int choice;
  do {
    printMenu();
    choice = readInt("Choose an option: ", 0, 7);
    switch (choice) {
      case 1: {
        int howMany = readInt("How many questions? (1-10): ", 1, 10);
        double band = runQuiz(bank, count, -1, howMany, shuffle);
        if (band != NOT_MEASURED) student.addAttempt(NOT_MEASURED, band, NOT_MEASURED, NOT_MEASURED);
        break;
      }
      case 2: {
        cout << "\n";
        for (int t = 0; t < NUM_TYPES; t++) cout << "  " << t + 1 << ". " << TYPE_NAMES[t] << "\n";
        int type = readInt("Question type: ", 1, NUM_TYPES) - 1;
        double band = runQuiz(bank, count, type, 5, shuffle);  // uses the default-style count of 5
        if (band != NOT_MEASURED) student.addAttempt(NOT_MEASURED, band, NOT_MEASURED, NOT_MEASURED);
        break;
      }
      case 3:
        bandCalculator(student);
        break;
      case 4:
        wordCounter();
        break;
      case 5:
        student.printHistory();
        break;
      case 6:
        studyPlan(student);
        break;
      case 7:
        student.setTarget(readBand("New target band: "));
        cout << "Target set to " << student.getTarget() << ".\n";
        break;
      case 0:
        break;
    }
    student.save(fileName);  // save after every action so nothing is lost
  } while (choice != 0);

  cout << "Progress saved to " << fileName << ". Good luck with your IELTS, " << name << "!\n";
  return 0;
}
