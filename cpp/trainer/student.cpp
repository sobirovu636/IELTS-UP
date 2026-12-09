// student.cpp — the Student class: stores band history in a 2D array and
// saves/loads it with ofstream/ifstream (Weeks 10, 12 and 14).
// Acknowledgement: written with help from an AI assistant (Claude, by Anthropic),
// then reviewed, tested and explained by Ulugbek Sobirov.

#include <fstream>
#include <iomanip>
#include <iostream>

#include "../scoring.hpp"
#include "trainer.hpp"

using namespace std;

const string SKILL_NAMES[SKILLS] = {"Listening", "Reading", "Writing", "Speaking"};

// Constructor (Week 14): sets up a new student with an empty history.
Student::Student(const string& studentName, double target, bool general)
    : name(studentName), targetBand(target), generalTraining(general), attemptCount(0) {
  for (int row = 0; row < MAX_ATTEMPTS; row++)
    for (int col = 0; col < SKILLS; col++) history[row][col] = NOT_MEASURED;
}

void Student::setTarget(double band) {
  if (band >= 1 && band <= 9) targetBand = band;  // encapsulation: only valid values get in
}

bool Student::addAttempt(double listening, double reading, double writing, double speaking) {
  if (attemptCount == MAX_ATTEMPTS) {
    // History is full: drop the oldest row by moving every row up by one.
    for (int row = 1; row < MAX_ATTEMPTS; row++)
      for (int col = 0; col < SKILLS; col++) history[row - 1][col] = history[row][col];
    attemptCount--;
  }
  double row[SKILLS] = {listening, reading, writing, speaking};
  for (int col = 0; col < SKILLS; col++) history[attemptCount][col] = row[col];
  attemptCount++;
  return true;
}

// Latest measured band for one skill: search the column from the bottom up.
double Student::latest(int skill) const {
  for (int row = attemptCount - 1; row >= 0; row--) {
    if (history[row][skill] != NOT_MEASURED) return history[row][skill];
  }
  return NOT_MEASURED;
}

double Student::average(int skill) const {
  double sum = 0;
  int n = 0;
  for (int row = 0; row < attemptCount; row++) {
    if (history[row][skill] == NOT_MEASURED) continue;
    sum += history[row][skill];
    n++;
  }
  return n == 0 ? NOT_MEASURED : ielts::roundBand(sum / n);
}

double Student::best(int skill) const {
  double top = NOT_MEASURED;
  for (int row = 0; row < attemptCount; row++) {
    if (history[row][skill] > top) top = history[row][skill];
  }
  return top;
}

// Prints the history as a table, with averages at the bottom (nested loops over a 2D array).
void Student::printHistory() const {
  if (attemptCount == 0) {
    cout << "No results yet. Take a quiz or use the band calculator first.\n";
    return;
  }
  cout << "\n" << left << setw(8) << "Test";
  for (int s = 0; s < SKILLS; s++) cout << right << setw(11) << SKILL_NAMES[s];
  cout << right << setw(10) << "Overall" << "\n";

  cout << fixed << setprecision(1);
  for (int row = 0; row < attemptCount; row++) {
    cout << left << setw(8) << row + 1;
    bool complete = true;
    for (int col = 0; col < SKILLS; col++) {
      if (history[row][col] == NOT_MEASURED) {
        cout << right << setw(11) << "-";
        complete = false;
      } else {
        cout << right << setw(11) << history[row][col];
      }
    }
    if (complete)
      cout << right << setw(10) << ielts::overallBand(history[row][0], history[row][1], history[row][2], history[row][3]);
    else
      cout << right << setw(10) << "-";
    cout << "\n";
  }

  cout << left << setw(8) << "Average";
  for (int col = 0; col < SKILLS; col++) {
    double avg = average(col);
    if (avg == NOT_MEASURED) cout << right << setw(11) << "-";
    else cout << right << setw(11) << avg;
  }
  cout << "\n" << left << setw(8) << "Best";
  for (int col = 0; col < SKILLS; col++) {
    double b = best(col);
    if (b == NOT_MEASURED) cout << right << setw(11) << "-";
    else cout << right << setw(11) << b;
  }
  cout << "\n";
}

// File format:  line 1 name, line 2 "target general", then one line per attempt "L R W S".
bool Student::save(const string& fileName) const {
  ofstream out(fileName);
  if (!out) return false;
  out << name << "\n" << targetBand << " " << (generalTraining ? 1 : 0) << "\n";
  for (int row = 0; row < attemptCount; row++) {
    for (int col = 0; col < SKILLS; col++) out << history[row][col] << (col + 1 < SKILLS ? " " : "\n");
  }
  out.close();
  return true;
}

bool Student::load(const string& fileName) {
  ifstream in(fileName);
  if (!in) return false;
  string savedName;
  getline(in, savedName);
  int general = 0;
  in >> targetBand >> general;
  generalTraining = (general == 1);
  attemptCount = 0;
  double l, r, w, s;
  while (in >> l >> r >> w >> s) addAttempt(l, r, w, s);
  in.close();
  return true;
}
