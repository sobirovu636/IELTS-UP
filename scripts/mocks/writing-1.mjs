// Writing Test 1 — original tasks written for IELTS Up. Marked by the AI examiner.
export default {
  id: 'writing-1',
  skill: 'writing',
  title: 'Writing Test 1 (Tasks 1 and 2)',
  minutes: 60,
  questions: [],
  tasks: [
    {
      task: 1,
      minWords: 150,
      suggestedMinutes: 20,
      prompt:
        'The bar chart below shows the average number of hours per week that young people aged 16 to 24 in one country spent on five leisure activities in 2010 and 2025. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
      chart: {
        title: 'Average hours per week on leisure activities, ages 16–24',
        series: ['2010', '2025'],
        unit: 'hours',
        rows: [
          ['Television', 12, 5],
          ['Social media', 6, 14],
          ['Gaming', 6, 9],
          ['Sport', 5, 4],
          ['Reading', 4, 2],
        ],
      },
    },
    {
      task: 2,
      minWords: 250,
      suggestedMinutes: 40,
      prompt:
        'In many countries, the number of people who live alone is increasing. What are the reasons for this? Is it a positive or a negative development?',
    },
  ],
}
