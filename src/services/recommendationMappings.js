export const STORY_SUBJECTS = {
  romance: ['contemporary romance', 'romantic comedy'],
  mystery: ['mystery fiction', 'detective fiction'],
  fluff: ['romantic comedy', 'cozy fantasy'],
  fantasy: ['fantasy fiction', 'romantic fantasy'],
  comedy: ['humorous fiction', 'romantic comedy'],
  drama: ['contemporary fiction', 'family fiction'],
  adventure: ['adventure fiction', 'survival fiction'],
  'true-crime': ['true crime', 'criminal investigation'],
  angst: ['young adult fiction', 'emotional fiction'],
  thriller: ['psychological thriller', 'suspense fiction'],
  horror: ['horror fiction', 'supernatural fiction'],
  'sci-fi': ['science fiction', 'space opera'],
  historical: ['historical fiction', 'historical romance'],
  'coming-of-age': ['coming of age', 'young adult fiction'],
  nonfiction: ['memoir', 'popular nonfiction'],
};

export const SCREEN_SUBJECTS = {
  ...STORY_SUBJECTS,
  documentaries: ['memoir', 'popular science', 'history'],
  animation: ['graphic novels', 'fantasy fiction'],
  action: ['action thriller', 'adventure fiction'],
  reality: ['celebrity memoirs', 'contemporary romance'],
};

export const VIBE_SUBJECTS = {
  cozy: ['cozy fantasy', 'small town romance', 'cozy mystery'],
  funny: ['romantic comedy', 'humorous fiction'],
  romantic: ['contemporary romance', 'romantic fantasy'],
  emotional: ['family fiction', 'contemporary fiction'],
  dark: ['gothic fiction', 'psychological thriller'],
  exciting: ['adventure fiction', 'action thriller'],
  'thought-provoking': ['literary fiction', 'speculative fiction'],
};

export const HOOK_SUBJECTS = {
  'plot-twists': ['psychological thriller', 'mystery fiction'],
  characters: ['contemporary fiction', 'coming of age'],
  romance: ['contemporary romance', 'romantic fantasy'],
  mysteries: ['detective fiction', 'mystery fiction'],
  'world-building': ['epic fantasy', 'science fiction'],
  emotional: ['family fiction', 'contemporary fiction'],
  humor: ['humorous fiction', 'romantic comedy'],
  action: ['adventure fiction', 'action thriller'],
  themes: ['literary fiction', 'speculative fiction'],
};

export const MEDIA_SUBJECTS = {
  'walking-dead': ['post-apocalyptic fiction', 'zombies'],
  'stranger-things': ['supernatural fiction', 'horror fiction'],
  bridgerton: ['regency romance', 'historical romance'],
  'last-of-us': ['post-apocalyptic fiction', 'survival fiction'],
  'harry-potter': ['magic schools', 'fantasy fiction'],
  'hunger-games': ['dystopian fiction', 'young adult science fiction'],
  wednesday: ['gothic fiction', 'supernatural mystery'],
  you: ['psychological thriller', 'obsession'],
  'outer-banks': ['treasure hunting', 'young adult mystery'],
  'gilmore-girls': ['small town romance', 'family fiction'],
  'greys-anatomy': ['medical romance', 'medical fiction'],
  'criminal-minds': ['crime fiction', 'psychological thriller'],
  'summer-turned-pretty': ['summer romance', 'young adult romance'],
  twilight: ['paranormal romance', 'vampires'],
  'percy-jackson': ['mythology', 'young adult fantasy'],
  'lord-of-the-rings': ['epic fantasy', 'high fantasy'],
  'maze-runner': ['dystopian fiction', 'survival fiction'],
  'gossip-girl': ['young adult romance', 'boarding schools'],
  heartstopper: ['LGBTQ romance', 'young adult romance'],
  'never-have-i-ever': ['coming of age', 'young adult romance'],
  friends: ['friendship fiction', 'romantic comedy'],
  'new-girl': ['romantic comedy', 'contemporary romance'],
  'modern-family': ['family fiction', 'humorous fiction'],
  office: ['workplace romance', 'humorous fiction'],
  'black-mirror': ['speculative fiction', 'dystopian fiction'],
  'breaking-bad': ['crime fiction', 'crime thriller'],
  'good-place': ['philosophical fiction', 'humorous fiction'],
  'queens-gambit': ['historical fiction', 'coming of age'],
  interstellar: ['space exploration', 'science fiction'],
};

// Curated title and author pairs.
// Resolve actual work IDs and covers through Open Library.
export const MEDIA_BOOKS = {
  'walking-dead': [
    ['World War Z', 'Max Brooks'],
    ['The Girl with All the Gifts', 'M. R. Carey'],
    ['The Passage', 'Justin Cronin'],
    ['The Book of the Unnamed Midwife', 'Meg Elison'],
  ],
  'stranger-things': [
    ['The Institute', 'Stephen King'],
    ['My Best Friend’s Exorcism', 'Grady Hendrix'],
    ['The Saturday Night Ghost Club', 'Craig Davidson'],
    ['The Chalk Man', 'C. J. Tudor'],
  ],
  bridgerton: [
    ['The Duke and I', 'Julia Quinn'],
    ['The Duchess Deal', 'Tessa Dare'],
    ['The Wisteria Society of Lady Scoundrels', 'India Holton'],
    ['Bringing Down the Duke', 'Evie Dunmore'],
  ],
  'last-of-us': [
    ['Station Eleven', 'Emily St. John Mandel'],
    ['The Girl with All the Gifts', 'M. R. Carey'],
    ['The Book of M', 'Peng Shepherd'],
    ['The Road', 'Cormac McCarthy'],
  ],
  'harry-potter': [
    ['A Deadly Education', 'Naomi Novik'],
    ['Nevermoor', 'Jessica Townsend'],
    ['The Atlas Six', 'Olivie Blake'],
    ['Amari and the Night Brothers', 'B. B. Alston'],
  ],
  'hunger-games': [
    ['Divergent', 'Veronica Roth'],
    ['Red Queen', 'Victoria Aveyard'],
    ['The Testing', 'Joelle Charbonneau'],
    ['The Ballad of Songbirds and Snakes', 'Suzanne Collins'],
  ],
  wednesday: [
    ['A Study in Drowning', 'Ava Reid'],
    ['Belladonna', 'Adalyn Grace'],
    ['Ninth House', 'Leigh Bardugo'],
    ['Gallant', 'V. E. Schwab'],
  ],
  you: [
    ['You', 'Caroline Kepnes'],
    ['The Silent Patient', 'Alex Michaelides'],
    ['The Housemaid', 'Freida McFadden'],
    ['Gone Girl', 'Gillian Flynn'],
  ],
  'outer-banks': [
    ['The Inheritance Games', 'Jennifer Lynn Barnes'],
    ['We Were Liars', 'E. Lockhart'],
    ['The Cousins', 'Karen M. McManus'],
    ['The Box in the Woods', 'Maureen Johnson'],
  ],
  'gilmore-girls': [
    ['The Pumpkin Spice Café', 'Laurie Gilmore'],
    ['The Cinnamon Bun Book Store', 'Laurie Gilmore'],
    ['Book Lovers', 'Emily Henry'],
    ['The City Baker’s Guide to Country Living', 'Louise Miller'],
  ],
  'greys-anatomy': [
    ['Yours Truly', 'Abby Jimenez'],
    ['The Worst Best Man', 'Mia Sosa'],
    ['The Beauty in Breaking', 'Michele Harper'],
    ['This Is Going to Hurt', 'Adam Kay'],
  ],
  'criminal-minds': [
    ['The Naturals', 'Jennifer Lynn Barnes'],
    ['The Whisper Man', 'Alex North'],
    ['The Chestnut Man', 'Søren Sveistrup'],
    ['A Good Girl’s Guide to Murder', 'Holly Jackson'],
  ],
  'summer-turned-pretty': [
    ['Every Summer After', 'Carley Fortune'],
    ['Meet Me at the Lake', 'Carley Fortune'],
    ['Love & Gelato', 'Jenna Evans Welch'],
    ['One True Loves', 'Taylor Jenkins Reid'],
  ],
  twilight: [
    ['Crave', 'Tracy Wolff'],
    ['The Serpent and the Wings of Night', 'Carissa Broadbent'],
    ['A Discovery of Witches', 'Deborah Harkness'],
    ['Vampire Academy', 'Richelle Mead'],
  ],
  'percy-jackson': [
    ['The Sun and the Star', 'Rick Riordan'],
    ['Aru Shah and the End of Time', 'Roshani Chokshi'],
    ['The Storm Runner', 'J. C. Cervantes'],
    ['The Song of Achilles', 'Madeline Miller'],
  ],
  'lord-of-the-rings': [
    ['The Way of Kings', 'Brandon Sanderson'],
    ['The Priory of the Orange Tree', 'Samantha Shannon'],
    ['The Name of the Wind', 'Patrick Rothfuss'],
    ['The Fifth Season', 'N. K. Jemisin'],
  ],
  'maze-runner': [
    ['The Darkest Minds', 'Alexandra Bracken'],
    ['The Testing', 'Joelle Charbonneau'],
    ['Legend', 'Marie Lu'],
    ['Scythe', 'Neal Shusterman'],
  ],
  'gossip-girl': [
    ['The Inheritance Games', 'Jennifer Lynn Barnes'],
    ['The Thousandth Floor', 'Katharine McGee'],
    ['American Royals', 'Katharine McGee'],
    ['The Ivies', 'Alexa Donne'],
  ],
  heartstopper: [
    ['Loveless', 'Alice Oseman'],
    ['Red, White & Royal Blue', 'Casey McQuiston'],
    ['Aristotle and Dante Discover the Secrets of the Universe', 'Benjamin Alire Sáenz'],
    ['The Charm Offensive', 'Alison Cochrun'],
  ],
  'never-have-i-ever': [
    ['When Dimple Met Rishi', 'Sandhya Menon'],
    ['To All the Boys I’ve Loved Before', 'Jenny Han'],
    ['A Pho Love Story', 'Loan Le'],
    ['Today Tonight Tomorrow', 'Rachel Lynn Solomon'],
  ],
  friends: [
    ['Happy Place', 'Emily Henry'],
    ['People We Meet on Vacation', 'Emily Henry'],
    ['The Flatshare', 'Beth O’Leary'],
    ['The Wedding People', 'Alison Espach'],
  ],
  'new-girl': [
    ['The Roommate', 'Rosie Danan'],
    ['The Flatshare', 'Beth O’Leary'],
    ['The Love Hypothesis', 'Ali Hazelwood'],
    ['The Unhoneymooners', 'Christina Lauren'],
  ],
  'modern-family': [
    ['The Most Fun We Ever Had', 'Claire Lombardo'],
    ['The Guncle', 'Steven Rowley'],
    ['This Is Where I Leave You', 'Jonathan Tropper'],
    ['The Celebrants', 'Steven Rowley'],
  ],
  office: [
    ['The Hating Game', 'Sally Thorne'],
    ['The Spanish Love Deception', 'Elena Armas'],
    ['Attachments', 'Rainbow Rowell'],
    ['The Ex Talk', 'Rachel Lynn Solomon'],
  ],
  'black-mirror': [
    ['Dark Matter', 'Blake Crouch'],
    ['Recursion', 'Blake Crouch'],
    ['The Circle', 'Dave Eggers'],
    ['The Every', 'Dave Eggers'],
  ],
  'breaking-bad': [
    ['The Force', 'Don Winslow'],
    ['The Cartel', 'Don Winslow'],
    ['Blacktop Wasteland', 'S. A. Cosby'],
    ['Razorblade Tears', 'S. A. Cosby'],
  ],
  'good-place': [
    ['The Midnight Library', 'Matt Haig'],
    ['Under the Whispering Door', 'TJ Klune'],
    ['The Humans', 'Matt Haig'],
    ['The Measure', 'Nikki Erlick'],
  ],
  'queens-gambit': [
    ['The Queen’s Gambit', 'Walter Tevis'],
    ['Lessons in Chemistry', 'Bonnie Garmus'],
    ['The Seven Husbands of Evelyn Hugo', 'Taylor Jenkins Reid'],
    ['Carrie Soto Is Back', 'Taylor Jenkins Reid'],
  ],
  interstellar: [
    ['Project Hail Mary', 'Andy Weir'],
    ['The Martian', 'Andy Weir'],
    ['The Three-Body Problem', 'Cixin Liu'],
    ['Children of Time', 'Adrian Tchaikovsky'],
  ],
};

// Reading habits and preferences affect candidate ranking.
// Positive values favor shorter or more accessible books.
export const READING_PREFERENCES = {
  'about-you': {
    'love-reading': { length: -1, accessible: 0 },
    'read-sometimes': { length: 1, accessible: 1 },
    'trying-to-read': { length: 2, accessible: 2 },
    'don-t-read': { length: 3, accessible: 3 },
  },
  commitment: {
    'quick-reads': { targetPages: 220 },
    medium: { targetPages: 330 },
    'deep-dives': { targetPages: 500 },
    'any-length': { unrestricted: true },
  },
  pacing: {
    fast: { pace: 2 },
    mixed: { pace: 0 },
    slow: { pace: -2 },
    'not-sure': { pace: 0 },
  },
  'reading-barriers': {
    'slow-start': { pace: 2 },
    'too-many-characters': { accessible: 2 },
    confusing: { accessible: 3 },
    'not-enough-action': { pace: 2 },
    'lose-interest': { pace: 1, accessible: 1 },
    'too-long': { length: 3 },
    busy: { length: 2 },
    'not-sure': {},
  },
  'reading-rhythm': {
    daily: { length: 0 },
    'few-times': { length: 1 },
    weekends: { length: 0 },
    whenever: { length: 2 },
    'not-sure': { length: 1 },
  },
  'reading-days': {
    '5-min': { length: 3, accessible: 2 },
    '10-min': { length: 2, accessible: 1 },
    '20-min': { length: 1 },
    '30-min': { length: 0 },
    'not-sure': { length: 1 },
  },
};

export const DISCOVERY_SUBJECTS = [
  'contemporary fiction',
  'contemporary romance',
  'fantasy fiction',
  'mystery fiction',
  'science fiction',
  'memoir',
];
