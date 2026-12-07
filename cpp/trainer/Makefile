CXX ?= g++
CXXFLAGS ?= -std=c++17 -Wall -Wextra -O2
SRC = main.cpp quiz.cpp student.cpp tools.cpp

trainer: $(SRC) trainer.hpp ../scoring.hpp
	$(CXX) $(CXXFLAGS) -o trainer $(SRC)

tests: tests.cpp quiz.cpp student.cpp tools.cpp trainer.hpp ../scoring.hpp
	$(CXX) $(CXXFLAGS) -o tests tests.cpp quiz.cpp student.cpp tools.cpp

test: tests
	./tests

clean:
	rm -f trainer tests progress_*.txt
