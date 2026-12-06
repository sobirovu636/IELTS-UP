// Listening Test 1 (full, Parts 1–4) — original scripts and questions written for IELTS Up.
// Audio is generated in the browser with text-to-speech, one voice per speaker.

const part1 = {
  id: 'L1',
  title: 'Part 1: Joining a sports centre',
  context: 'You will hear a woman phoning a sports centre to ask about membership.',
  speakers: { A: { label: 'Receptionist', accent: 'en-GB', pitch: 1.0, rate: 0.95 }, B: { label: 'Caller', accent: 'en-GB', pitch: 1.25, rate: 0.95 } },
  script: [
    ['A', 'Good morning, Riverside Sports Centre. How can I help?'],
    ['B', 'Hi, I’m thinking of joining the centre and I wanted to find out a bit more about membership.'],
    ['A', 'Of course. Can I take your name first?'],
    ['B', 'Yes, it’s Laura Penhall. That’s P-E-N-H-A-L-L.'],
    ['A', 'Thank you, Laura. And are you interested in using the gym, the pool, or both?'],
    ['B', 'Mainly the pool, actually. I used to swim a lot, and I’d like to start again.'],
    ['A', 'Right. We have two options. Standard membership is thirty-two pounds a month and includes the pool and the gym at any time. Or there’s off-peak membership, which is nineteen pounds a month, but you can only come before four o’clock on weekdays.'],
    ['B', 'Hmm, I work in an office until five, so off-peak wouldn’t really work for me. I’ll go for the standard one.'],
    ['A', 'No problem. There’s also a one-off joining fee of fifteen pounds, but if you join before the end of this month, we don’t charge it.'],
    ['B', 'Oh, that’s good. And do I need to bring anything when I come in to sign up?'],
    ['A', 'Just some form of photo ID, like a passport or driving licence, and we’ll take a photo for your membership card here.'],
    ['B', 'OK. And is the pool very busy?'],
    ['A', 'It can be in the early evening. The quietest time is usually after half past eight at night. Also, on Tuesdays the pool closes at six for swimming club, so I’d avoid that day.'],
    ['B', 'Good to know. Do you run any classes? I’ve heard about something called aqua fitness.'],
    ['A', 'Yes, aqua fitness is very popular. It’s on Thursday evenings at seven, and it’s free for standard members. You just need to book a place at reception, because numbers are limited to twenty.'],
    ['B', 'Great. And where exactly are you? I’ve only driven past.'],
    ['A', 'We’re on Mill Road, opposite the library. The car park entrance is round the back, in Station Lane, and parking is free for members for up to three hours.'],
    ['B', 'Perfect. I think I’ll come in on Saturday morning to sign up.'],
    ['A', 'Lovely. We open at seven on Saturdays. See you then, Laura.'],
  ],
  questions: [
    { type: 'completion', instructions: 'Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.', prompt: 'Caller’s surname: __________', answer: ['Penhall'], wordLimit: 1, evidence: 'it’s Laura Penhall', explanation: 'She spells it: P-E-N-H-A-L-L.' },
    { type: 'completion', instructions: 'Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.', prompt: 'Main facility she wants to use: the __________', answer: ['pool'], wordLimit: 1, evidence: 'Mainly the pool, actually.', explanation: 'She says "mainly the pool".' },
    { type: 'completion', instructions: 'Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.', prompt: 'Standard membership: £__________ per month', answer: ['32', 'thirty-two', '32.00'], wordLimit: 1, evidence: 'Standard membership is thirty-two pounds a month', explanation: 'Standard is £32. Off-peak (£19) is the distractor.' },
    { type: 'completion', instructions: 'Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.', prompt: 'Off-peak members can only come before __________ o’clock on weekdays', answer: ['4', 'four'], wordLimit: 1, evidence: 'you can only come before four o’clock on weekdays', explanation: 'Before four o’clock. She works until five, which is the distractor.' },
    { type: 'completion', instructions: 'Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.', prompt: 'Joining fee (not charged this month): £__________', answer: ['15', 'fifteen'], wordLimit: 1, evidence: 'a one-off joining fee of fifteen pounds', explanation: 'The joining fee is £15.' },
    { type: 'completion', instructions: 'Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.', prompt: 'To sign up, bring photo __________', answer: ['ID', 'identification'], wordLimit: 1, evidence: 'Just some form of photo ID', explanation: '"Some form of photo ID, like a passport or driving licence".' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.', prompt: 'The pool closes at 6 pm on __________ for swimming club', answer: ['Tuesday', 'Tuesdays'], wordLimit: 1, evidence: 'on Tuesdays the pool closes at six for swimming club', explanation: 'On Tuesdays the pool closes at six.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.', prompt: 'Aqua fitness: Thursday at 7 pm, maximum __________ people', answer: ['20', 'twenty'], wordLimit: 1, evidence: 'numbers are limited to twenty', explanation: 'Numbers are limited to twenty.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.', prompt: 'The centre is on Mill Road, opposite the __________', answer: ['library'], wordLimit: 1, evidence: 'We’re on Mill Road, opposite the library.', explanation: 'Opposite the library.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.', prompt: 'Car park entrance: in __________ Lane', answer: ['Station'], wordLimit: 1, evidence: 'The car park entrance is round the back, in Station Lane', explanation: 'The car park entrance is in Station Lane.' },
  ],
}

const part2 = {
  id: 'L2',
  title: 'Part 2: A guided walk in the old town',
  context: 'You will hear a tour guide talking to a group of visitors at the start of a walking tour.',
  speakers: { A: { label: 'Guide', accent: 'en-GB', pitch: 0.9, rate: 0.95 } },
  script: [
    ['A', 'Good afternoon, everyone, and welcome to the Old Town walking tour. My name’s Daniel, and I’ll be your guide for the next ninety minutes.'],
    ['A', 'Before we set off, a few practical points. The walk is about three kilometres long, and most of it is flat, but there are some steep steps near the castle, so please take care there. If anyone would prefer to avoid the steps, there’s a lift beside the museum, and I’ll meet you at the top.'],
    ['A', 'We’ll start here in Market Square. Many people assume the square is named after the market that’s held here today, but in fact the original market sold wool, not food, and it was the wool trade that made the town rich in the fifteenth century.'],
    ['A', 'From here we’ll walk down Bridge Street to the river. The bridge you’ll see is not the original one. The first wooden bridge was destroyed by a flood in 1702, and the stone bridge that replaced it was built about twenty years later.'],
    ['A', 'After the river, we’ll climb up to the castle. The castle itself is closed for repairs this month, which is a shame, but the gardens around it are open, and they have the best view of the whole town.'],
    ['A', 'Our next stop is the cathedral. Please remember that photography is allowed inside, but you mustn’t use a flash, because it damages the old paintings on the walls.'],
    ['A', 'We’ll finish the tour at the Town Museum at about half past four. Your ticket for this walk also gives you half-price entry to the museum, so do keep it with you.'],
    ['A', 'Finally, if you’d like something to eat afterwards, I’d recommend the café on the top floor of the museum. It’s run by local volunteers, and all the money goes to protecting the old buildings we’ll see today. Right, if you’d like to follow me…'],
  ],
  questions: [
    { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', prompt: 'How long will the walking tour last?', options: ['A  60 minutes', 'B  90 minutes', 'C  3 hours'], answer: ['B'], evidence: 'I’ll be your guide for the next ninety minutes', explanation: '"The next ninety minutes". Three is the distance in kilometres, not hours.' },
    { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', prompt: 'What can visitors do to avoid the steep steps?', options: ['A  take a bus to the castle', 'B  wait in the museum', 'C  use a lift'], answer: ['C'], evidence: 'there’s a lift beside the museum', explanation: 'There is a lift beside the museum; the guide meets them at the top.' },
    { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', prompt: 'What made the town rich in the fifteenth century?', options: ['A  the food market', 'B  the wool trade', 'C  the river port'], answer: ['B'], evidence: 'it was the wool trade that made the town rich in the fifteenth century', explanation: 'People assume food, but the guide says it was wool.' },
    { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', prompt: 'What happened to the first bridge?', options: ['A  It was destroyed by a flood.', 'B  It was replaced because it was too narrow.', 'C  It burned down in 1702.'], answer: ['A'], evidence: 'The first wooden bridge was destroyed by a flood in 1702', explanation: 'A flood destroyed it. 1702 is correct but it did not burn.' },
    { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', prompt: 'What can visitors do at the castle this month?', options: ['A  go inside the castle', 'B  visit the gardens', 'C  see the repair work'], answer: ['B'], evidence: 'the gardens around it are open', explanation: 'The castle is closed, but the gardens are open.' },
    { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', prompt: 'What rule applies inside the cathedral?', options: ['A  No photographs are allowed.', 'B  Visitors must not use a flash.', 'C  Visitors must stay silent.'], answer: ['B'], evidence: 'you mustn’t use a flash', explanation: 'Photos are allowed, but no flash.' },
    { type: 'completion', instructions: 'Complete the sentences below. Write ONE WORD AND/OR A NUMBER for each answer.', prompt: 'The flash damages the old __________ on the walls.', answer: ['paintings'], wordLimit: 1, evidence: 'it damages the old paintings on the walls', explanation: 'The flash damages the old paintings.' },
    { type: 'completion', instructions: 'Complete the sentences below. Write ONE WORD AND/OR A NUMBER for each answer.', prompt: 'The tour ticket gives __________ entry to the museum.', answer: ['half-price', 'half price'], wordLimit: 2, evidence: 'gives you half-price entry to the museum', explanation: 'The ticket gives half-price entry.' },
    { type: 'completion', instructions: 'Complete the sentences below. Write ONE WORD AND/OR A NUMBER for each answer.', prompt: 'The café is on the top __________ of the museum.', answer: ['floor'], wordLimit: 1, evidence: 'the café on the top floor of the museum', explanation: 'The café is on the top floor.' },
    { type: 'completion', instructions: 'Complete the sentences below. Write ONE WORD AND/OR A NUMBER for each answer.', prompt: 'The café is run by local __________.', answer: ['volunteers'], wordLimit: 1, evidence: 'It’s run by local volunteers', explanation: 'Run by local volunteers.' },
  ],
}

const part3 = {
  id: 'L3',
  title: 'Part 3: Planning a research project',
  context: 'You will hear two students, Maya and Tom, talking to their tutor about a project on food waste in the university canteen.',
  speakers: {
    A: { label: 'Tutor', accent: 'en-GB', pitch: 0.85, rate: 0.95 },
    B: { label: 'Maya', accent: 'en-AU', pitch: 1.25, rate: 0.98 },
    C: { label: 'Tom', accent: 'en-GB', pitch: 1.0, rate: 0.98 },
  },
  script: [
    ['A', 'Come in, both of you. So, you wanted to talk about your project on food waste. How is it going?'],
    ['B', 'Quite well, I think. We decided to focus on the main canteen, because it serves the most students, about two thousand meals a day.'],
    ['A', 'Good. And what made you choose food waste in the first place?'],
    ['C', 'Well, at first we wanted to look at plastic packaging, but there was already a lot of research on that. Then Maya saw the bins behind the kitchen one evening and they were completely full of uneaten food.'],
    ['B', 'Yes, that was the moment we changed our minds. It just seemed like a bigger problem that nobody was talking about.'],
    ['A', 'And how are you collecting your data?'],
    ['C', 'We’re weighing the food that comes back on the plates. We did it for one week at lunchtime. We wanted to do dinner as well, but the kitchen manager said it would be too difficult for her staff.'],
    ['A', 'That’s fair. One week isn’t very long, though. Did anything surprise you?'],
    ['B', 'Yes. We expected meat to be the biggest problem, because it’s the most expensive. But actually it was rice and potatoes. Students take large portions and then leave half of it.'],
    ['C', 'And it was much worse on Fridays. We think that’s because a lot of students go home for the weekend and don’t feel like eating a full meal.'],
    ['A', 'Interesting. Have you thought about solutions yet?'],
    ['B', 'We have a few ideas. One is smaller plates. There’s some evidence that people take less food when the plate is smaller.'],
    ['C', 'I’m not so sure about that one, actually. Students might just come back for a second plate, and then there’s more washing up. I prefer the idea of letting students choose the portion size themselves.'],
    ['A', 'What about the cost? Would a small portion be cheaper?'],
    ['C', 'That’s the plan. If it costs less, people will have a reason to choose it.'],
    ['A', 'And how will you present all this?'],
    ['B', 'We’re going to write the report, of course, but we’d also like to make a short poster for the canteen itself, so that students can see the results.'],
    ['A', 'I like that. Just make sure you get permission from the catering office before you put anything up. And for the report, I’d suggest you add a section comparing your results with another university. That would make your conclusions much stronger.'],
    ['C', 'OK. Is there a word limit?'],
    ['A', 'Three thousand words, not including the tables. And please send me your first draft by the twelfth of March, so I have time to give you feedback.'],
  ],
  questions: [
    { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', prompt: 'Why did the students choose the main canteen?', options: ['A  It is the cheapest place to eat.', 'B  It serves the most students.', 'C  The manager asked them to study it.'], answer: ['B'], evidence: 'because it serves the most students', explanation: 'Maya says it serves the most students, about two thousand meals a day.' },
    { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', prompt: 'Why did they change their topic from plastic packaging?', options: ['A  Plastic had already been studied a lot.', 'B  Their tutor suggested food waste.', 'C  They could not get data on plastic.'], answer: ['A'], evidence: 'there was already a lot of research on that', explanation: 'There was already a lot of research on plastic packaging. Seeing the full bins then made them choose food waste.' },
    { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', prompt: 'Why did they not collect data at dinner?', options: ['A  The canteen is closed in the evening.', 'B  They did not have enough time.', 'C  It would cause problems for the kitchen staff.'], answer: ['C'], evidence: 'it would be too difficult for her staff', explanation: 'The kitchen manager said it would be too difficult for her staff.' },
    { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', prompt: 'Which food was wasted the most?', options: ['A  meat', 'B  rice and potatoes', 'C  vegetables'], answer: ['B'], evidence: 'actually it was rice and potatoes', explanation: 'They expected meat, but it was actually rice and potatoes.' },
    { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', prompt: 'What do the students think explains the waste on Fridays?', options: ['A  The menu is less popular.', 'B  Students are tired at the end of the week.', 'C  Many students are going home.'], answer: ['C'], evidence: 'a lot of students go home for the weekend', explanation: 'Many students go home for the weekend and do not want a full meal.' },
    { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', prompt: 'What is Tom’s opinion of using smaller plates?', options: ['A  It may not reduce the amount of food taken.', 'B  It would be too expensive.', 'C  It is the best of their ideas.'], answer: ['A'], evidence: 'Students might just come back for a second plate', explanation: 'Tom thinks students might just take a second plate.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD ONLY for each answer.', prompt: 'Solution Tom prefers: students choose their own portion __________', answer: ['size'], wordLimit: 1, evidence: 'letting students choose the portion size themselves', explanation: 'Students choose the portion size themselves.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD ONLY for each answer.', prompt: 'Make a __________ to show results in the canteen', answer: ['poster'], wordLimit: 1, evidence: 'make a short poster for the canteen itself', explanation: 'A short poster for the canteen.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD ONLY for each answer.', prompt: 'Get permission from the catering __________ first', answer: ['office'], wordLimit: 1, evidence: 'get permission from the catering office', explanation: 'Permission from the catering office.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD ONLY for each answer.', prompt: 'Report: compare results with another __________', answer: ['university'], wordLimit: 1, evidence: 'comparing your results with another university', explanation: 'Compare with another university.' },
  ],
}

const part4 = {
  id: 'L4',
  title: 'Part 4: Urban bees',
  context: 'You will hear part of a lecture about keeping bees in cities.',
  speakers: { A: { label: 'Lecturer', accent: 'en-US', pitch: 1.1, rate: 0.95 } },
  script: [
    ['A', 'Today I want to look at something that might seem surprising: the growth of beekeeping in cities. Over the last twenty years, the number of hives on roofs, in parks and even on office balconies has increased dramatically in many European and North American cities.'],
    ['A', 'So why are bees doing well in cities? The first reason is variety. In the countryside, large farms often grow just one crop, so bees may have plenty of food for a few weeks and then almost nothing. City gardens, on the other hand, contain hundreds of different plants that flower at different times, which gives bees a steady supply of food from spring to autumn.'],
    ['A', 'The second reason is temperature. Cities are usually two or three degrees warmer than the surrounding countryside, an effect known as the urban heat island. This means bees can start collecting food earlier in the year.'],
    ['A', 'A third reason, and perhaps the most important, is chemicals. Many farms use pesticides that can harm bees, while in a lot of cities the use of these chemicals in public parks has now been banned.'],
    ['A', 'Now, you might expect city honey to be polluted, given the traffic. However, tests in several cities have found that honey produced in urban areas is generally just as clean as honey from the countryside. The bees seem to act as a kind of filter.'],
    ['A', 'That said, there are real concerns. Some scientists warn that there are now too many hives in certain cities. In one study, the number of hives in the city centre doubled in just five years, but the number of flowering plants stayed the same. As a result, honeybees may be competing with wild bees for the same limited food.'],
    ['A', 'This is important because wild bees, not honeybees, do most of the work of pollinating many plants. So simply adding more hives is not the answer.'],
    ['A', 'What, then, can cities do? Researchers suggest a few things. First, rather than adding hives, cities should plant more flowers, especially native species, along roads and railway lines. Second, they recommend leaving some areas of grass uncut, because many wild bees build their nests in the ground. And finally, some cities now require a licence for new hives, so they can control the total number.'],
    ['A', 'In the next session, we’ll look at a project in one city where school children monitor bee populations. But first, let’s take a few questions.'],
  ],
  questions: [
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD ONLY for each answer.', prompt: 'Countryside farms often grow only one __________', answer: ['crop'], wordLimit: 1, evidence: 'large farms often grow just one crop', explanation: 'Farms often grow just one crop.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD ONLY for each answer.', prompt: 'City gardens give bees food from spring to __________', answer: ['autumn', 'fall'], wordLimit: 1, evidence: 'a steady supply of food from spring to autumn', explanation: 'From spring to autumn.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD ONLY for each answer.', prompt: 'Higher city temperatures: the urban heat __________', answer: ['island'], wordLimit: 1, evidence: 'an effect known as the urban heat island', explanation: 'The urban heat island.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD ONLY for each answer.', prompt: 'Many cities have banned __________ in public parks', answer: ['pesticides', 'chemicals'], wordLimit: 1, evidence: 'the use of these chemicals in public parks has now been banned', explanation: 'Pesticides (the chemicals) are banned in many city parks.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD ONLY for each answer.', prompt: 'City honey is generally as __________ as country honey', answer: ['clean'], wordLimit: 1, evidence: 'just as clean as honey from the countryside', explanation: 'Just as clean as country honey.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD ONLY for each answer.', prompt: 'In one study, city-centre hives doubled in __________ years', answer: ['five', '5'], wordLimit: 1, evidence: 'doubled in just five years', explanation: 'Doubled in five years.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD ONLY for each answer.', prompt: 'Honeybees may compete with __________ bees for food', answer: ['wild'], wordLimit: 1, evidence: 'competing with wild bees for the same limited food', explanation: 'Competing with wild bees.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD ONLY for each answer.', prompt: 'Plant flowers, especially __________ species, along roads', answer: ['native'], wordLimit: 1, evidence: 'especially native species', explanation: 'Especially native species.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD ONLY for each answer.', prompt: 'Leave some __________ uncut, as wild bees nest in the ground', answer: ['grass'], wordLimit: 1, evidence: 'leaving some areas of grass uncut', explanation: 'Leave some areas of grass uncut.' },
    { type: 'completion', instructions: 'Complete the notes below. Write ONE WORD ONLY for each answer.', prompt: 'Some cities require a __________ for new hives', answer: ['licence', 'license'], wordLimit: 1, evidence: 'require a licence for new hives', explanation: 'A licence is required for new hives.' },
  ],
}

let n = 0
const parts = [part1, part2, part3, part4].map((p) => ({
  id: p.id,
  title: p.title,
  context: p.context,
  speakers: p.speakers,
  script: p.script.map(([speaker, text]) => ({ speaker, text })),
}))
const questions = [part1, part2, part3, part4].flatMap((p) =>
  p.questions.map((q) => ({ id: `q${++n}`, passage: p.id, group: p.id, options: null, wordLimit: null, difficulty: 2, ...q }))
)

export default {
  id: 'listening-1',
  skill: 'listening',
  title: 'Listening Test 1 (full, 4 parts)',
  minutes: 30,
  parts,
  questions,
}
