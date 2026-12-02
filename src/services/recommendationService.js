import { supabase } from '../supabaseClient';
import { QUIZ_SECTIONS } from '../quiz/quizData';
import { fetchUserShelvesWithBooks } from './shelfService';

const searchCache = new Map();
const SEARCH_TTL = 30 * 60 * 1000;
const MAX_CONCURRENT = 2;
const REQUEST_TIMEOUT = 8000;

let activeRequests = 0;
const requestQueue = [];

function processQueue() {
  while (activeRequests < MAX_CONCURRENT && requestQueue.length) {
    const task = requestQueue.shift();
    activeRequests++;

    Promise.resolve()
      .then(task.run)
      .then(task.resolve, task.reject)
      .finally(() => {
        activeRequests--;
        processQueue();
      });
  }
}

function queueRequest(run) {
  return new Promise((resolve, reject) => {
    requestQueue.push({ run, resolve, reject });
    processQueue();
  });
}

function normalize(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function fingerprint(book) {
  return `${normalize(book.title)}|${normalize(
    String(book.author ?? '').split(',')[0]
  )}`;
}

function quote(value) {
  return `"${String(value ?? '')
    .replace(/["\\]/g, ' ')
    .trim()}"`;
}

function isValidBook(doc) {
  const title = String(doc.title || '').toLowerCase();
  const author = (doc.author_name || []).join(' ').toLowerCase();

  if (/diary of a wimpy kid|captain underpants|dog man|dork diaries|geronimo stilton|junie b\. jones|magic tree house/.test(title)) {
    return false;
  }

  if (/jeff kinney|dav pilkey|rachel ren[eé]e russell/.test(author)) {
    return false;
  }

  if (!doc.key || !doc.title || !doc.author_name?.length || !doc.cover_i) {
    return false;
  }

  if (!/^\/works\/OL\d+W$|^OL\d+W$/.test(doc.key)) {
    return false;
  }

  if (/\b(summary|study guide|workbook|box set|boxed set|omnibus|trivia|coloring book)\b/i.test(doc.title)) {
    return false;
  }

  const subjects = (doc.subject ?? []).join(' ').toLowerCase();

  if (/\b(picture books?|board books?|preschool|nursery rhymes|early readers?)\b/.test(subjects)) {
    return false;
  }

  return true;
}

function mapBook(doc) {
  return {
    bookId: doc.key.split('/').pop(),
    title: doc.title,
    author: doc.author_name[0],
    coverUrl: `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg?default=false`,
    firstPublishYear: doc.first_publish_year || null,
    pageCount: doc.number_of_pages_median || null,
    popularity: doc.readinglog_count || 0,
    ratingsCount: doc.ratings_count || 0,
    averageRating: doc.ratings_average || 0,
    subjects: doc.subject ?? [],
  };
}

function popularityScore(book) {
  const year = new Date().getFullYear();
  const age = Math.max(0, year - (book.firstPublishYear || 2000));

  return (
    Math.log1p(book.popularity) * 4 +
    Math.log1p(book.ratingsCount) * 3 +
    Math.max(0, 15 - age) * 0.8 +
    (book.ratingsCount >= 10 ? book.averageRating * 2 : 0)
  );
}

export async function searchRecommendationBooks(query, limit = 40) {
  const cacheKey = `${query}:${limit}`;
  const cached = searchCache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < SEARCH_TTL) {
    return cached.promise;
  }

  const promise = queueRequest(async () => {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT
    );

    try {
      const params = new URLSearchParams({
        q: query,
        sort: 'readinglog',
        limit: String(limit),
        fields: [
          'key',
          'title',
          'author_name',
          'cover_i',
          'first_publish_year',
          'number_of_pages_median',
          'readinglog_count',
          'ratings_count',
          'ratings_average',
          'subject',
        ].join(','),
      });

      const response = await fetch(
        `https://openlibrary.org/search.json?${params}`,
        { signal: controller.signal }
      );

      if (!response.ok) {
        throw new Error(`Open Library returned ${response.status}`);
      }

      const data = await response.json();
      const seen = new Set();

      return (data.docs ?? [])
        .filter(isValidBook)
        .map(mapBook)
        .sort((a, b) => popularityScore(b) - popularityScore(a))
        .filter(book => {
          const key = fingerprint(book);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
    } catch (error) {
      console.warn('Recommendation search failed:', query, error);
      searchCache.delete(cacheKey);
      return [];
    } finally {
      clearTimeout(timeout);
    }
  });

  searchCache.set(cacheKey, {
    timestamp: Date.now(),
    promise,
  });

  return promise;
}

export async function loadRecommendationProfile(userId) {
  if (!userId) {
    return {
      preferences: {},
      shelves: [],
      savedBooks: [],
      reviews: [],
    };
  }

  const results = await Promise.allSettled([
    supabase
      .from('profiles')
      .select('reading_preferences')
      .eq('id', userId)
      .maybeSingle(),

    fetchUserShelvesWithBooks(userId),

    supabase
      .from('saved_books')
      .select('open_library_id,title,author,reading_status')
      .eq('user_id', userId),

    supabase
      .from('book_reviews')
      .select('*')
      .eq('user_id', userId),
  ]);

  function unwrap(result, fallback) {
    if (result.status !== 'fulfilled') return fallback;
    if (result.value?.error) return fallback;
    return result.value?.data ?? result.value ?? fallback;
  }

  return {
    preferences: unwrap(results[0], {})?.reading_preferences || {},
    shelves: unwrap(results[1], []),
    savedBooks: unwrap(results[2], []),
    reviews: unwrap(results[3], []),
  };
}

function getSelectedAnswers(preferences, sectionId) {
  const value = preferences?.[sectionId];

  return Array.isArray(value)
    ? value.filter(item => typeof item === 'string')
    : typeof value === 'string'
      ? [value]
      : [];
}

function getCustomAnswers(preferences, sectionId) {
  if (!getSelectedAnswers(preferences, sectionId).includes('other')) {
    return [];
  }

  const values = preferences?.[`${sectionId}-other`];

  if (!Array.isArray(values)) return [];

  return [...new Set(
    values
      .filter(value => typeof value === 'string')
      .map(value => value.trim().slice(0, 80))
      .filter(Boolean)
  )];
}

const CUSTOM_MEDIA_SUBJECTS = {
  'the vampire diaries': ['paranormal romance', 'vampires'],
  'vampire diaries': ['paranormal romance', 'vampires'],
  'the originals': ['supernatural fiction', 'vampires'],
  'teen wolf': ['werewolves', 'supernatural fiction'],
  'game of thrones': ['epic fantasy', 'political fantasy'],
  'house of the dragon': ['epic fantasy', 'dragons'],
  'suits': ['legal fiction', 'legal thrillers'],
  'the rookie': ['police fiction', 'crime fiction'],
  'supernatural': ['supernatural fiction', 'urban fantasy'],
  'pretty little liars': ['young adult mystery', 'psychological thriller'],
  'euphoria': ['coming of age', 'young adult fiction'],
  'one tree hill': ['coming of age', 'contemporary romance'],
  'the oc': ['young adult romance', 'coming of age'],
  'the 100': ['dystopian fiction', 'survival fiction'],
  'the witcher': ['dark fantasy', 'epic fantasy'],
  'the crown': ['historical fiction', 'royalty'],
  'downton abbey': ['historical fiction', 'historical romance'],
  'the notebook': ['contemporary romance', 'love stories'],
  'inception': ['speculative fiction', 'psychological thriller'],
  'dune': ['space opera', 'science fiction'],
  'the good doctor': ['medical fiction', 'medical romance'],
  'brooklyn nine-nine': ['humorous fiction', 'detective fiction'],
  'desperate housewives': ['domestic suspense', 'family fiction'],
  'sex and the city': ['friendship fiction', 'contemporary romance'],
  'the bear': ['culinary fiction', 'family fiction'],
  'arcane': ['fantasy fiction', 'steampunk'],
  'avatar the last airbender': ['epic fantasy', 'adventure fiction'],
  'one piece': ['adventure fiction', 'pirates'],
  'attack on titan': ['dark fantasy', 'dystopian fiction'],
  'squid game': ['dystopian fiction', 'survival fiction'],
  'money heist': ['heist fiction', 'crime thrillers'],
};

function normalizeMediaTitle(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveCustomMediaSubjects(title) {
  const normalized = normalizeMediaTitle(title);

  return Object.entries(CUSTOM_MEDIA_SUBJECTS)
    .find(([name]) => normalizeMediaTitle(name) === normalized)?.[1]
    || [];
}

import {
  STORY_SUBJECTS,
  SCREEN_SUBJECTS,
  VIBE_SUBJECTS,
  HOOK_SUBJECTS,
  MEDIA_SUBJECTS,
  MEDIA_BOOKS,
  READING_PREFERENCES,
  DISCOVERY_SUBJECTS,
} from './recommendationMappings';

const mediaMetadataCache = new Map();

const TV_GENRE_SUBJECTS = {
  'science-fiction': ['science fiction', 'speculative fiction'],
  'thriller': ['thrillers', 'psychological thriller'],
  'crime': ['crime fiction', 'crime thrillers'],
  'mystery': ['mystery fiction', 'detective fiction'],
  'fantasy': ['fantasy fiction'],
  'horror': ['horror fiction', 'supernatural fiction'],
  'romance': ['romance fiction'],
  'comedy': ['humorous fiction'],
  'action': ['action and adventure fiction'],
  'adventure': ['adventure fiction'],
  'medical': ['medical fiction'],
  'legal': ['legal thrillers'],
  'western': ['western fiction'],
  'war': ['war fiction'],
  'history': ['historical fiction'],
  'family': ['family fiction'],
  'supernatural': ['supernatural fiction'],
  'espionage': ['spy fiction'],
};

const MEDIA_THEME_RULES = [
  [/\b(mafia|mobster|gangster|organized crime|crime family)\b/i,
    ['mafia fiction', 'organized crime', 'crime fiction']],
  [/\b(memory|memories|identity|consciousness)\b/i,
    ['psychological fiction', 'speculative fiction']],
  [/\b(corporate|corporation|workplace|office workers)\b/i,
    ['corporate fiction', 'workplace fiction']],
  [/\b(dystopia|dystopian|totalitarian)\b/i,
    ['dystopian fiction']],
  [/\b(zombie|zombies|undead|apocalypse)\b/i,
    ['apocalyptic fiction', 'survival fiction']],
  [/\b(vampire|vampires)\b/i,
    ['vampire fiction', 'paranormal romance']],
  [/\b(murder|serial killer|detective|investigation)\b/i,
    ['crime fiction', 'detective fiction']],
  [/\b(time travel|time loop)\b/i,
    ['time travel fiction', 'science fiction']],
  [/\b(royal|royalty|kingdom|throne)\b/i,
    ['royalty', 'historical fiction']],
  [/\b(heist|robbery)\b/i,
    ['heist fiction', 'crime fiction']],
  [/\b(artificial intelligence|robots|androids)\b/i,
    ['artificial intelligence', 'science fiction']],
  [/\b(teenagers|high school|coming of age)\b/i,
    ['coming of age', 'young adult fiction']],
  [/\b(family secrets|family conflict|dysfunctional family)\b/i,
    ['family fiction', 'domestic suspense']],
  [/\b(space travel|spaceship|alien|aliens)\b/i,
    ['space opera', 'science fiction']],
];

async function resolveDynamicMediaSubjects(title) {
  const key = normalizeMediaTitle(title);

  if (mediaMetadataCache.has(key)) {
    return mediaMetadataCache.get(key);
  }

  try {
    const response = await fetch(
      `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(title)}`,
      { signal: AbortSignal.timeout(5000) }
    );

    if (!response.ok) return [];

    const results = await response.json();

    // Avoid recommending books based on an unrelated show.
    const match = results.find(item =>
      normalizeMediaTitle(item.show?.name) === key
    );

    if (!match?.show) return [];

    const show = match.show;
    const summary = String(show.summary || '')
      .replace(/<[^>]*>/g, ' ');

    const themes = MEDIA_THEME_RULES.flatMap(
      ([pattern, subjects]) =>
        pattern.test(summary) ? subjects : []
    );

    const genres = (show.genres || []).flatMap(
      genre => TV_GENRE_SUBJECTS[genre.toLowerCase()] || []
    );

    const subjects = unique([...themes, ...genres]).slice(0, 8);

    if (subjects.length) {
      mediaMetadataCache.set(key, subjects);
    }

    return subjects;
  } catch (error) {
    console.warn('Custom media lookup failed:', title, error);
    return [];
  }
}

function getAnswerLabel(sectionId, answerId) {
  return QUIZ_SECTIONS
    .find(section => section.id === sectionId)
    ?.options.find(option => option.id === answerId)
    ?.label || answerId;
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function subjectQuery(subjects) {
  return `(${unique(subjects)
    .map(subject => `subject:${quote(subject)}`)
    .join(' OR ')}) AND language:eng AND first_publish_year:[2005 TO ${new Date().getFullYear()}]`;
}

function getReadingProfile(preferences) {
  const profile = {
    length: 0,
    accessible: 0,
    pace: 0,
    targetPages: null,
    unrestricted: false,
  };

  for (const [section, mappings] of Object.entries(READING_PREFERENCES)) {
    for (const answer of getSelectedAnswers(preferences, section)) {
      const values = mappings[answer] || {};

      profile.length += values.length || 0;
      profile.accessible += values.accessible || 0;
      profile.pace += values.pace || 0;

      if (values.targetPages) {
        profile.targetPages = values.targetPages;
      }

      if (values.unrestricted) {
        profile.unrestricted = true;
      }
    }
  }

  return profile;
}

function readingFitScore(book, profile) {
  let score = 0;
  const pages = book.pageCount;
  const subjects = book.subjects.join(' ').toLowerCase();

  if (pages && !profile.unrestricted) {
    const target = profile.targetPages ||
      Math.max(180, 360 - profile.length * 15);

    score += Math.max(
      -12,
      12 - Math.abs(pages - target) / 25
    );
  }

  if (profile.pace > 0 &&
      /thriller|suspense|adventure|mystery|action/.test(subjects)) {
    score += Math.min(12, profile.pace * 2);
  }

  if (profile.pace < 0 &&
      /literary fiction|historical fiction|epic fantasy/.test(subjects)) {
    score += 6;
  }

  if (profile.accessible > 0 &&
      /young adult|romantic comedy|graphic novel|short stories/.test(subjects)) {
    score += Math.min(10, profile.accessible * 2);
  }

  return score;
}

function buildQuizPlans(preferences) {
  const plans = [];

  function addPlan(title, subjects, curated = []) {
    if (!subjects.length && !curated.length) return;

    plans.push({
      title,
      subjects: unique(subjects),
      curated,
    });
  }

  for (const id of getSelectedAnswers(preferences, 'movies-tv')) {
    if (MEDIA_SUBJECTS[id]) {
      addPlan(
        `Because You Like: ${getAnswerLabel('movies-tv', id)}`,
        id === 'gilmore-girls'
          ? ['small town romance', 'cozy romance', 'contemporary romance']
          : MEDIA_SUBJECTS[id],
        MEDIA_BOOKS[id] || []
      );
    }
  }

  for (const title of getCustomAnswers(preferences, 'movies-tv')) {
    const preset = QUIZ_SECTIONS
      .find(section => section.id === 'movies-tv')
      ?.options.find(option =>
        normalizeMediaTitle(option.label) === normalizeMediaTitle(title)
      );

    const subjects = MEDIA_SUBJECTS[preset?.id]
      || resolveCustomMediaSubjects(title);

    if (subjects.length) {
      addPlan(
        `Because You Like: ${title}`,
        subjects,
        MEDIA_BOOKS[preset?.id] || []
      );
    } else {
      plans.push({
        title: `Because You Like: ${title}`,
        subjects: [],
        curated: [],
        customMediaTitle: title,
      });
    }
  }

  const groups = [
    ['stories', STORY_SUBJECTS, 'Stories You Love'],
    ['screen-time', SCREEN_SUBJECTS, 'Inspired by What You Watch'],
    ['vibe', VIBE_SUBJECTS, 'Match Your Mood'],
    ['story-hooks', HOOK_SUBJECTS, 'Stories That Keep You Hooked'],
  ];

  for (const [section, mapping, heading] of groups) {
    const answers = getSelectedAnswers(preferences, section);

    for (const answer of answers) {
      if (mapping[answer]) {
        addPlan(
          `${heading}: ${getAnswerLabel(section, answer)}`,
          mapping[answer]
        );
      }
    }

    for (const custom of getCustomAnswers(preferences, section)) {
      addPlan(`${heading}: ${custom}`, [custom]);
    }

    if (answers.some(answer =>
      ['everything', 'surprise', 'not-sure'].includes(answer)
    )) {
      addPlan('Discover Something New', DISCOVERY_SUBJECTS);
    }
  }

  return plans;
}

async function resolveCuratedBooks(entries) {
  if (!entries.length) return [];

  const query = entries.map(([title, author]) =>
    `(title:${quote(title)} AND author:${quote(author)})`
  ).join(' OR ');

  const candidates = await searchRecommendationBooks(
    `(${query}) AND language:eng`,
    40
  );

  return entries.flatMap(([title, author]) => {
    const match = candidates.find(book =>
      normalize(book.title) === normalize(title) &&
      normalize(book.author) === normalize(author)
    );

    return match ? [match] : [];
  });
}

async function loadQuizPlan(plan, profile) {
  if (plan.customMediaTitle) {
    const subjects = await resolveDynamicMediaSubjects(
      plan.customMediaTitle
    );

    if (!subjects.length) {
      console.info(
        'No media metadata found for:',
        plan.customMediaTitle
      );
      return { title: plan.title, books: [] };
    }

    plan = { ...plan, subjects };
  }

  const [curated, discovered] = await Promise.all([
    resolveCuratedBooks(plan.curated || []),
    plan.subjects.length
      ? searchRecommendationBooks(subjectQuery(plan.subjects))
      : Promise.resolve([]),
  ]);

  const curatedIds = new Set(curated.map(book => book.bookId));
  const seen = new Set();

  const books = [...curated, ...discovered]
    .filter(book => {
      const key = fingerprint(book);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => {
      const score = book =>
        popularityScore(book) +
        readingFitScore(book, profile) +
        (curatedIds.has(book.bookId) ? 100 : 0);

      return score(b) - score(a);
    });

  return {
    title: plan.title,
    books,
  };
}

function getActivitySignals(data) {
  const excludedIds = new Set();
  const excludedTitles = new Set();
  const favoriteBooks = new Map();

  function getId(book) {
    return String(
      book.bookId ||
      book.book_id ||
      book.open_library_id ||
      ''
    ).split('/').pop();
  }

  function getTitle(book) {
    return book.title || book.book_title || '';
  }

  function exclude(book) {
    const id = getId(book);
    const title = getTitle(book);

    if (id) excludedIds.add(id);
    if (title) excludedTitles.add(normalize(title));
  }

  function addFavorite(book, weight) {
    const id = getId(book);
    const title = getTitle(book);
    const author = book.author || book.book_author || '';

    if (!title) return;

    const key = id || normalize(title);
    const existing = favoriteBooks.get(key);

    if (!existing || existing.weight < weight) {
      favoriteBooks.set(key, {
        bookId: id,
        title,
        author,
        weight,
      });
    }
  }

  for (const book of data.savedBooks || []) {
    const status = normalize(book.reading_status);

    if (/dnf|didnotfinish|abandoned/.test(status)) {
      exclude(book);
      continue;
    }

    if (/finished|completed|^read$/.test(status)) {
      exclude(book);
      addFavorite(book, 3);
    } else if (/currentlyreading|currentread|^reading$/.test(status)) {
      exclude(book);
      addFavorite(book, 2);
    }
  }

  for (const shelf of data.shelves || []) {
    const name = normalize(shelf.name || shelf.title || '');
    const books = shelf.books || [];

    for (const book of books) {
      if (/dnf|didnotfinish|abandoned/.test(name)) {
        exclude(book);
        continue;
      }

      if (/top4|favorite|favourite/.test(name)) {
        addFavorite(book, 6);
      } else if (/finished|completed|^read$/.test(name)) {
        exclude(book);
        addFavorite(book, 3);
      } else if (!/wanttoread|toberead|^tbr$/.test(name)) {
        addFavorite(book, 2);
      }
    }
  }

  const rejectedIds = new Set();
  const rejectedTitles = new Set();

  for (const review of data.reviews || []) {
    const rating = Number(review.rating_out_of_10);

    exclude(review);

    if (rating >= 8) {
      addFavorite(review, rating === 10 ? 7 : 5);
    } else if (rating > 0 && rating <= 5) {
      rejectedIds.add(getId(review));
      rejectedTitles.add(normalize(getTitle(review)));
    }
  }

  return {
    excludedIds,
    excludedTitles,
    favorites: [...favoriteBooks.values()]
      .filter(book =>
        !rejectedIds.has(book.bookId) &&
        !rejectedTitles.has(normalize(book.title))
      )
      .sort((a, b) => b.weight - a.weight),
  };
}

async function loadFavoriteRecommendations(favorite, profile) {
  const query = favorite.bookId && /^OL\d+W$/.test(favorite.bookId)
    ? `key:${quote(`/works/${favorite.bookId}`)}`
    : `title:${quote(favorite.title)}${
        favorite.author
          ? ` AND author:${quote(favorite.author)}`
          : ''
      }`;

  const matches = await searchRecommendationBooks(query, 10);

  const source = matches.find(book =>
    book.bookId === favorite.bookId ||
    (
      normalize(book.title) === normalize(favorite.title) &&
      (!favorite.author ||
        normalize(book.author) === normalize(favorite.author))
    )
  );

  const author = source?.author || favorite.author;

  const subjects = (source?.subjects || [])
    .filter(subject =>
      /romance|fantasy|mystery|thriller|horror|science fiction|historical fiction|adventure|dystopia|coming of age|memoir|detective|supernatural/i.test(subject)
    )
    .filter(subject => subject.length < 70)
    .slice(0, 4);

  const [similar, sameAuthor] = await Promise.all([
    subjects.length
      ? searchRecommendationBooks(subjectQuery(subjects), 30)
      : Promise.resolve([]),

    author
      ? searchRecommendationBooks(
          `author:${quote(author)} AND language:eng`,
          20
        )
      : Promise.resolve([]),
  ]);

  return {
    title: `Because You Enjoyed: ${favorite.title}`,
    books: [...similar, ...sameAuthor]
      .filter(book =>
        book.bookId !== favorite.bookId &&
        normalize(book.title) !== normalize(favorite.title)
      )
      .sort((a, b) => {
        const score = book =>
          popularityScore(book) +
          readingFitScore(book, profile) +
          (normalize(book.author) === normalize(author) ? 8 : 0);

        return score(b) - score(a);
      }),
  };
}

export async function fetchSmartRecommendations(
  userId,
  onUpdate = () => {},
  isCancelled = () => false
) {
  const data = await loadRecommendationProfile(userId);

  if (isCancelled()) return [];

  const profile = getReadingProfile(data.preferences);
  const activity = getActivitySignals(data);
  const quizPlans = buildQuizPlans(data.preferences);

  const shelves = [];
  const seenIds = new Set();
  const seenBooks = new Set();

  function publish(result) {
    if (isCancelled() || !result?.books?.length) return;

    const books = [];

    for (const book of result.books) {
      const key = fingerprint(book);

      if (
        activity.excludedIds.has(book.bookId) ||
        activity.excludedTitles.has(normalize(book.title)) ||
        seenIds.has(book.bookId) ||
        seenBooks.has(key)
      ) {
        continue;
      }

      if (books.some(existing =>
        existing.bookId === book.bookId ||
        fingerprint(existing) === key ||
        normalize(existing.title) === normalize(book.title) ||
        existing.coverUrl === book.coverUrl
      )) continue;

      books.push(book);

      if (books.length === 10) break;
    }

    if (books.length < 2) return;

    for (const book of books) {
      seenIds.add(book.bookId);
      seenBooks.add(fingerprint(book));
    }

    shelves.push({
      title: result.title,
      books,
    });

    onUpdate([...shelves]);
  }

  const jobs = [];

  // Prioritize the strongest reading activity signals.
  for (const favorite of activity.favorites.slice(0, 4)) {
    jobs.push(() =>
      loadFavoriteRecommendations(favorite, profile)
    );
  }

  // Include every selected quiz preference.
  const orderedQuizPlans = [
    ...quizPlans.filter(plan => plan.customMediaTitle),
    ...quizPlans.filter(plan => !plan.customMediaTitle),
  ];

  for (const plan of orderedQuizPlans) {
    jobs.push(() => loadQuizPlan(plan, profile));
  }

  jobs.push(() => loadQuizPlan({
    title: 'Discover Something New',
    subjects: DISCOVERY_SUBJECTS,
    curated: [],
  }, profile));

  // Process two recommendation rows at a time.
  for (let i = 0; i < jobs.length; i += 2) {
    if (isCancelled()) break;

    await Promise.allSettled(
      jobs.slice(i, i + 2).map(async job => {
        const result = await job();
        publish(result);
      })
    );
  }

  return shelves;
}
