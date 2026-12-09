# C++ in IELTS Up

There are two C++ parts, and they share the same scoring code:

| Part | What it is | Files |
|---|---|---|
| **Scoring core** | IELTS answer checking, band tables, band rounding, word counting | `cpp/scoring.hpp` |
| **IELTS Up Trainer** | Console program: reading quizzes, band calculator, word counter, progress history, study plan | `cpp/trainer/` |
| **Website engine** | `scoring.hpp` compiled to WebAssembly; the live website uses it to mark every test | `cpp/scoring.cpp` → `public/wasm/scoring.wasm` |

## Build and run the Trainer

You need any C++17 compiler (g++, clang++, or Visual Studio / Code::Blocks on Windows).

```bash
cd cpp/trainer
make            # or: g++ -std=c++17 -Wall -o trainer main.cpp quiz.cpp student.cpp tools.cpp
./trainer       # on Windows: trainer.exe
make test       # runs the 38 automatic tests
```

Run it from the `cpp/trainer` folder so it finds `data/questions.txt`.
`./trainer --no-shuffle` keeps the questions in file order, which is handy for a live demo.

On Windows without `make`: create a project with the four `.cpp` files
(`main.cpp`, `quiz.cpp`, `student.cpp`, `tools.cpp`) and set the working directory to `cpp/trainer`.

## Sample session

Input typed by the user is shown after each prompt.

```
What is your name? Ulugbek
Academic or General Training? (a/g): a
What band do you need? (for example 6.5): 7
Choose an option: 9
Please enter a number from 0 to 7.        <- invalid input is rejected
Choose an option: 1
How many questions? (1-10): 2
> Caravans usually travelled during the hottest part of the day.
Your answer:   false
Correct!
...
Choose an option: 3
Listening raw score (0-40): 30
Reading raw score (0-40): 28
Writing Task 1 band: 6
Writing Task 2 band: 6.5
Speaking band: 6
OVERALL: 6.5  (competent user)
```

## Screenshots

| | |
|---|---|
| ![Compiling and running the tests](docs/screenshots/compile.png) | ![Main menu and invalid input](docs/screenshots/menu.png) |
| ![Reading quiz question](docs/screenshots/quiz.png) | ![Quiz results](docs/screenshots/results.png) |
| ![Band calculator](docs/screenshots/calculator.png) | ![Word counter](docs/screenshots/wordcount.png) |
| ![Progress history](docs/screenshots/progress.png) | ![Study plan](docs/screenshots/plan.png) |

## The problem it solves

IELTS students rarely know their real band or what to practise next. The Trainer marks
reading questions with official-style rules (word limits, T/F/NG short forms, ignoring capitals
and articles), converts raw scores to IELTS bands with the official rounding, keeps each
student's results in a file, and turns the gaps to their target band into a weekly study plan.

## Where each syllabus topic is used

| Week | Topic | Where to find it |
|---|---|---|
| 1–2 | Program structure, `main()`, comments, `cout`/`cin` | `main.cpp` (`main`, `printMenu`); comments at the top of every file |
| 3 | Variables, data types, constants, formatted output | Constants in `trainer.hpp` and `scoring.hpp`; `setw`/`setprecision` tables in `student.cpp` (`printHistory`) and `tools.cpp` (`studyPlan`) |
| 4 | Arithmetic, relational, logical operators | Percent and scaled score in `runQuiz`; averages in `Student::average`; `?:` in `wordCounter` |
| 5 | if / else-if ladder / switch | Menu `switch` in `main.cpp`; band description ladder in `printBand`; `switch` in `ielts::rawToBand` |
| 6 | while, do-while, for, nested loops, break, continue | Menu `do-while` in `main`; essay `do-while` in `wordCounter`; `break`/`continue` in `runQuiz`; `readInt` retry `while` loop |
| 7 | Functions, parameters, return values | Every module; e.g. `loadQuestions`, `isCorrect`, `ielts::roundBand` |
| 8 | Scope, overloading, default arguments, modular programming | Global `bank` array and `static` helpers; overloaded `printBand(...)` and `countWords(...)` in `tools.cpp`; defaults in `runQuiz`, `printWrapped`, `readBand`, `Student(...)`; four modules + header |
| 9 | One-dimensional arrays | `bank[]`, `order[]` in `runQuiz`; `options[]`/`answers[]` in `Question`; band tables in `scoring.hpp` |
| 10 | Two-dimensional arrays | `Student::history[MAX_ATTEMPTS][SKILLS]` with row/column loops; `results[NUM_TYPES][2]` in `runQuiz` |
| 11 | C-style strings and `string` operations | `makeFileName` and `normalizeAnswer` (char arrays); `find`/`substr`/`length` in `loadQuestions` and `printWrapped` |
| 12 | Structures, `ifstream`, `ofstream` | `struct Question`, `struct BandStep`; `loadQuestions` (ifstream); `Student::save` (ofstream) / `Student::load` (ifstream) |
| 13 | Pointers, pointer arithmetic, pointers and arrays | `swapInts(int*, int*)` and `shuffleOrder`; weakest skill pointer and pointer subtraction in `studyPlan`; `lookupBand(const BandStep*)`; pointer copy loop in `normalizeAnswer` |
| 14 | Classes, objects, encapsulation, constructors | `class Student` in `trainer.hpp` / `student.cpp`: private data, constructor, `setTarget` only accepts valid bands |

## How it is built (algorithm summary)

1. **Load**: read `data/questions.txt` line by line, split each `key=value`, fill a `Question`, store it in the bank array.
2. **Quiz**: pick matching questions, shuffle their indexes, ask each one, mark with `ielts::checkAnswer`, tally a 2D results table.
3. **Mark**: normalise both answers (lower case, trim spaces, drop a final full stop and a leading a/an/the), expand T/F/NG/Y/N, enforce the word limit, compare against every accepted answer.
4. **Band**: scale the score to 40 questions, look it up in the band table, round averages the IELTS way (.25 up to .5, .75 up to the next band).
5. **Save**: write the student's history to `progress_<name>.txt` after every action; load it next time.
6. **Plan**: compare each skill's latest band with the target and suggest hours per week, weakest skill first.

## Updating the questions

`data/questions.txt` is generated from the website's question bank: `node scripts/export-cpp-data.mjs`.
You can also add questions by hand in the same `key=value` format, ending each one with `end`.

## Acknowledgement

Parts of this code were written with help from an AI assistant (Claude, by Anthropic).
I reviewed, tested and can explain every part of it. Each source file says so in its header comment.

Author: Ulugbek Sobirov(ID 260137) (individual project), Computer Programming 4-CPR-10-386, Central Asian University, Fall 2026-2027.
