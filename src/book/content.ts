/**
 * What is printed inside the book. Three hundred pages, ten chapters, thirty
 * pages each. A given page number always shows the same page.
 */

export interface Chapter {
  title: string;
  /** Index into FIGURES. */
  figure: number;
  caption: string;
  paragraphs: string[];
  exercise: string[];
  /** Notes left in the margin by a previous owner. */
  notes: string[];
}

/** Where each engraving sits on the 1536 by 1024 artwork sheet. */
export const FIGURES = [
  { x: 22, y: 22, w: 462, h: 290 }, // banyan
  { x: 592, y: 12, w: 352, h: 294 }, // balance
  { x: 1076, y: 12, w: 408, h: 316 }, // monsoon
  { x: 18, y: 376, w: 478, h: 250 }, // engine
  { x: 640, y: 344, w: 256, h: 314 }, // hibiscus
  { x: 1052, y: 352, w: 456, h: 312 }, // boat
  { x: 62, y: 662, w: 368, h: 330 }, // bat, ball and stumps
  { x: 622, y: 674, w: 282, h: 328 }, // telescope
  { x: 1098, y: 732, w: 398, h: 252 }, // inkpot
] as const;

export const FIGURE_SHEET = { width: 1536, height: 1024 } as const;

export const CHAPTERS: Chapter[] = [
  {
    title: "The Banyan Tree",
    figure: 0,
    caption: "A banyan with its hanging roots",
    paragraphs: [
      "The banyan is never in a hurry. It sends long roots down from its branches, and when a root touches the soil it thickens and becomes another trunk. In this way one old tree may cover an entire playground.",
      "Under a banyan there is always shade, and where there is shade there is usually a wicket. Three lines of chalk on the bark will do for stumps.",
      "Birds carry the seed from place to place. Many a banyan has begun its life in the crack of a wall, or on the roof of a school.",
      "Observe the leaf. It is thick and leathery, and when it is broken it gives a white milk. Press one in your notebook and write the date beside it.",
    ],
    exercise: [
      "Draw a banyan tree and name its parts.",
      "Why do some of its roots hang in the air?",
      "How many fielders can rest in its shade at noon?",
      "Collect five leaves from five different trees.",
    ],
    notes: ["V. IMP", "diagram for 5 marks", "H.W."],
  },
  {
    title: "Weights and Balances",
    figure: 1,
    caption: "The beam balance",
    paragraphs: [
      "A balance is at rest when the load in each pan is the same. Add a single grain of rice to one side and the beam will tell you at once.",
      "Place the object in the left pan and the weights in the right. Wait for the pointer to settle. Do not lean upon the table, and do not breathe upon the scale.",
      "A cricket ball weighs about 160 grams. It feels heavier when it is coming towards you, and heavier still when it has gone through a window.",
      "The shopkeeper, the chemist and the postmaster all trust the same instrument. A fair balance has no favourites.",
    ],
    exercise: [
      "A ball of 160 g is balanced by four equal weights. Find each.",
      "Why must the beam be level before you begin?",
      "Name three trades that cannot do without a balance.",
      "Weigh your school bag. Discuss the result with an adult.",
    ],
    notes: ["learn by heart", "imp. for unit test", "ask Sir"],
  },
  {
    title: "The Monsoon",
    figure: 2,
    caption: "First rain over the backwaters",
    paragraphs: [
      "The rains arrive in the first days of June. The sky turns the colour of slate, the wind changes its mind, and the first drops raise the smell of dust.",
      "Winds from the sea carry moisture inland. When they meet the hills they climb, grow cool, and let the water fall.",
      "The ground is now too wet for play. Those who were fielders yesterday are sailing paper boats today.",
      "Farmers watch the clouds more closely than any astronomer watches the stars. A late monsoon is talked about for years.",
    ],
    exercise: [
      "Explain how rain is formed. Use a diagram.",
      "Keep a rain chart for the month of July.",
      "Why is the leeward side of a hill dry?",
      "Rain has stopped play. Write six sentences about it.",
    ],
    notes: ["map work", "V. V. IMP", "holiday if it rains!!"],
  },
  {
    title: "The Steam Engine",
    figure: 3,
    caption: "Passenger engine and tender",
    paragraphs: [
      "Water, when it is boiled, becomes steam, and steam needs a great deal more room than water. Shut it inside a cylinder and it will push.",
      "The piston moves the rod, the rod turns the wheel, and the train leaves the station four minutes late.",
      "The fireman feeds the furnace and the driver keeps his eyes on the line. Between them they must arrive before the tea grows cold.",
      "Children on the platform wave at every train. It is a rule of the railway that somebody must always wave back.",
    ],
    exercise: [
      "A train 120 m long passes a pole in 6 seconds. Find its speed.",
      "What is the work of the piston?",
      "Why does the whistle seem lower once the engine has passed?",
      "Describe a journey you have made by rail.",
    ],
    notes: ["formula!", "came in last year paper", "window seat = mine"],
  },
  {
    title: "Parts of a Flower",
    figure: 4,
    caption: "Hibiscus, with bud and leaves",
    paragraphs: [
      "Take a fresh hibiscus and lay it upon a white sheet. Count the petals. There should be five.",
      "The long column in the middle carries the stamens, which are yellow with pollen. At its tip is the stigma, which divides into five.",
      "The green cup beneath the petals is called the calyx. It held the bud safely until the flower was ready.",
      "By evening the flower will have closed. It has one day in which to do everything, and it does not waste the morning.",
    ],
    exercise: [
      "Draw a hibiscus and label the calyx, petals and stamens.",
      "Which part of the flower becomes the fruit?",
      "Why are some flowers brightly coloured?",
      "Press a flower between two heavy books. Not this one.",
    ],
    notes: ["label neatly!", "diagram = 5 marks", "H.W. for Monday"],
  },
  {
    title: "Rivers and Boats",
    figure: 5,
    caption: "A country boat under sail",
    paragraphs: [
      "Long before there were roads there were rivers. Rice, salt, cloth and letters all travelled by water, and news travelled with them.",
      "The sail is cut in a triangle, so that the boat may cross the wind and need not always run before it.",
      "The boatman reads the river as you read this page. A smooth patch is deep, a wrinkled patch is shallow, and a silent patch is best avoided.",
      "Where the river bends, the outer bank is worn away and the inner bank grows. No river has ever stayed where it was drawn.",
    ],
    exercise: [
      "Name six great rivers and the sea each one reaches.",
      "How does a triangular sail differ from a square one?",
      "What is a delta? Draw one from above.",
      "A boat goes 12 km in 3 hours against the stream. Find its speed.",
    ],
    notes: ["map pointing", "imp.", "Riya owes me 2 samosas"],
  },
  {
    title: "The Last Period",
    figure: 6,
    caption: "Ready for the evening game",
    paragraphs: [
      "The bell had rung for the last period, and the master was late. Somebody at the back opened a history book. “Four,” he whispered, and wrote it down.",
      "By the time footsteps were heard in the corridor he was forty-six not out. The book was shut, the pencil was hidden, and every face was turned to the board.",
      "“And what were you reading?” asked the master. “History, sir,” said the boy, and it was.",
      "The master opened the book himself. He looked at the corner of the page for a long moment. “Six,” he said quietly, and began the lesson.",
    ],
    exercise: [
      "Why did the boy choose the history book?",
      "What had the master understood?",
      "Give the opposites of: late, quiet, hidden, out.",
      "Continue the story in your own words.",
    ],
    notes: ["best chapter", "46*", "Rahul was here"],
  },
  {
    title: "The Night Sky",
    figure: 7,
    caption: "Brass telescope on its stand",
    paragraphs: [
      "Choose a night without a moon and a roof without a lamp. Wait ten minutes. The longer you look, the more stars there will be.",
      "The planets do not twinkle. Through a small telescope you may see four moons beside Jupiter, just as Galileo did in the year 1610.",
      "The Pole Star keeps its place while the others go round it. Sailors have trusted it for longer than they have trusted maps.",
      "The light you see tonight left some of those stars before your school was built. Astronomy is a very patient kind of history.",
    ],
    exercise: [
      "Why do stars twinkle when planets do not?",
      "Find the Great Bear and draw it from memory.",
      "Who first saw the moons of Jupiter?",
      "Stay awake for one shooting star. Record the time.",
    ],
    notes: ["not in syllabus", "ask Dadi", "V. IMP"],
  },
  {
    title: "A Good Hand",
    figure: 8,
    caption: "Ink bottle and fountain pen",
    paragraphs: [
      "Sit straight. Hold the pen lightly, a little above the nib. A good hand is made slowly, and after that it is quick for life.",
      "Dip, touch the rim, and write. Blot the page before you turn it, or Monday's lesson will be printed upon Tuesday's.",
      "Leave a margin. It gives the teacher somewhere to be pleased.",
      "A letter should say what you would say if the person were sitting beside you. Begin there, and the spelling can follow.",
    ],
    exercise: [
      "Copy the first paragraph twice in your best hand.",
      "Write a letter to a friend you have not seen this year.",
      "Punctuate: come here said the umpire you are out",
      "Make sentences: boundary, patience, blot, century.",
    ],
    notes: ["10/10", "use blue ink only", "neatness = 2 marks"],
  },
  {
    title: "Sums for Revision",
    figure: 6,
    caption: "See question 3",
    paragraphs: [
      "Read each question twice before you begin. Show your working. An answer without working is only a guess with good luck.",
      "Chance has no memory. If a book has been opened nine times safely, the tenth opening is no more dangerous than the first.",
      "The average of a set is its total divided by the number in it. One very good day can hide a week of poor ones.",
      "Check your answer by working backwards. If you cannot return to where you started, you have not yet arrived.",
    ],
    exercise: [
      "A book has 300 pages. How many page numbers end in 0?",
      "Simplify: 156 ÷ 12 × 4.",
      "A batter scores 5 off each of 39 openings, then is out. Find the total.",
      "One opening in five ends the game. How brave are you?",
    ],
    notes: ["ans. 30", "ans. 52", "ans. 195", "very brave"],
  },
];

export const RUNNING_HEAD = "The General Reader";
