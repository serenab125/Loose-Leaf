import './App.css'
import { useEffect, useState } from 'react'
import { useAuth } from './account/useAuth'
import { CreateAccount } from './account/CreateAccount'
import ForgotPassword from './account/ForgotPassword'
import ResetPassword from './account/ResetPassword'
import { Login } from './account/Login'
import { Quiz } from './quiz/Quiz'
import Search from './pages/Search/Search'
import { Home } from './home/Home'
import { Profile } from './pages/Profile/Profile'
import BookDetail from './pages/BookDetail/BookDetail'
import UserProfile from './pages/UserProfile/UserProfile'
import ReviewsPreview from './components/Reviews/ReviewsPreview'
import ReadingTimer from './components/Timer/Timer'
import { supabase } from './supabaseClient'
import { getIncompleteQuizProgress } from './services/quizService'

const PAGE_ROUTES = {
  home: '/home',
  search: '/search',
  profile: '/profile',
  timer: '/timer',
}


function BottomNavigation({ view, goTo }) {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <button
        type="button"
        className={view === 'home' ? 'active' : ''}
        onClick={() => goTo('home')}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
        <span>Home</span>
      </button>

      <button
        type="button"
        className={view === 'timer' ? 'active' : ''}
        onClick={() => goTo('timer')}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
        <span>Timer</span>
      </button>

      <button
        type="button"
        className={view === 'search' ? 'active' : ''}
        onClick={() => goTo('search')}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <span>Search</span>
      </button>

      <button
        type="button"
        className={view === 'profile' ? 'active' : ''}
        onClick={() => goTo('profile')}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
        <span>Profile</span>
      </button>
    </nav>
  )
}

const ORIGIN_PAGE_LABELS = {
  home: 'Home',
  search: 'Search',
  profile: 'Profile',
  timer: 'Timer',
  'reviews-preview': 'Reviews',
}

function getNavigationView(userId) {
  const state = window.history.state
  const path = window.location.pathname
  if (
    (path.startsWith('/book/') || path.startsWith('/reader/')) &&
    state?.userId === userId &&
    PAGE_ROUTES[state.looseleafOrigin]
  ) {
    return state.looseleafOrigin
  }
  return getViewFromUrl()
}

function getViewFromUrl() {
  const path = window.location.pathname
  if (path === '/reset-password') return 'reset'
  return Object.entries(PAGE_ROUTES).find(
    ([, route]) => route === path
  )?.[0] || 'home'
}

function readPublicProfileId() {
  const match = window.location.pathname.match(
    /^\/reader\/([0-9a-f-]{36})$/i
  )
  return match?.[1] || null
}

function getBookId(book) {
  return book?.bookId || book?.book_id ||
    book?.open_library_id || book?.id
}

const bookStorageKey = (userId) =>
  `looseleaf_navigation_books_${userId}`

function readSavedBook(userId) {
  try {
    const path = window.location.pathname
    if (!path.startsWith('/book/')) return null
    const id = decodeURIComponent(path.slice(6))
    const books = JSON.parse(
      sessionStorage.getItem(bookStorageKey(userId)) || '{}'
    )
    const book = books[id]
    return book && String(getBookId(book)) === id ? book : null
  } catch {
    return null
  }
}

const skippedQuizKey = (userId) => `looseleaf_quiz_skipped_${userId}`

function readSkippedQuiz(userId) {
  return localStorage.getItem(skippedQuizKey(userId)) === 'true'
}

function App() {
  const { user, logout, initializing } = useAuth()

  const [currentBook, setCurrentBook] = useState(null)
  const [publicProfileId, setPublicProfileId] = useState(null)
  // Counts opened book/profile pages, excluding the original navigation tab.
  const [navigationDepth, setNavigationDepth] = useState(0)
  const [isRetakingQuiz, setIsRetakingQuiz] = useState(false)
  const [savedQuizProgress, setSavedQuizProgress] = useState(null)

  const [themePreference, setThemePreference] = useState({
    userId: null,
    enabled: false
  })

  const darkMode = Boolean(
    user?.id &&
    themePreference.userId === user.id &&
    themePreference.enabled
  )

  useEffect(() => {
    let cancelled = false

    if (!user?.id || initializing) return

    async function loadTheme() {
      const { data, error } = await supabase
        .from('profiles')
        .select('dark_mode')
        .eq('id', user.id)
        .maybeSingle()

      if (cancelled) return

      if (error) {
        console.error('Could not load theme preference:', error)
        return
      }

      setThemePreference({
        userId: user.id,
        enabled: data?.dark_mode === true
      })
    }

    loadTheme()

    return () => { cancelled = true }
  }, [user?.id, initializing])

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light'
  }, [darkMode])

  const setDarkMode = async (enabled) => {
    if (!user?.id) return

    const userId = user.id
    const previous = darkMode

    setThemePreference({ userId, enabled })

    const { data, error } = await supabase
      .from('profiles')
      .update({ dark_mode: enabled })
      .eq('id', userId)
      .select('id')
      .single()

    if (error || !data) {
      console.error('Could not save theme preference:', error)
      setThemePreference(current =>
        current.userId === userId && current.enabled === enabled
          ? { userId, enabled: previous }
          : current
      )
    }
  }

  const [view, setView] = useState(() => {
    if (window.location.pathname === '/reset-password') return 'reset'
    return 'login'
  })
  const [quizReady, setQuizReady] = useState(false)
  const [gateUserId, setGateUserId] = useState(null)

  // Start at the top whenever the active screen changes.
  const activeScreenKey = publicProfileId
    ? `reader:${publicProfileId}`
    : currentBook
      ? `book:${getBookId(currentBook)}`
      : view;

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant',
    });
  }, [activeScreenKey]);


  // Re-run the quiz-history check whenever the signed-in user changes.
  // This is the React-endorsed "adjust state during render" pattern; doing it
  // in the effect body would be a synchronous setState on every mount.
  if (user?.id !== gateUserId) {
    setGateUserId(user?.id)
    setPublicProfileId(null)
    setQuizReady(false)
    setSavedQuizProgress(null)
    setIsRetakingQuiz(false)
  }

  useEffect(() => {
    if (initializing || !user?.id) return

    let cancelled = false

    function restoreNavigation() {
      const book = readSavedBook(user.id)
      const nextView = getNavigationView(user.id)
      const profileId = readPublicProfileId()
      const savedDepth = Number(window.history.state?.looseleafDepth)
      setPublicProfileId(profileId)
      setCurrentBook(book)
      setView(nextView)
      setNavigationDepth(savedDepth || (book || profileId ? 1 : 0))

      if (!book && !profileId && nextView !== 'reset') {
        window.history.replaceState(
          {}, '', PAGE_ROUTES[nextView] || '/home'
        )
      }
    }

    if (window.location.pathname === '/reset-password') {
      setQuizReady(true)
      return
    }

    async function checkQuizHistory() {
      const { data, error } = await supabase
        .from('profiles')
        .select('reading_preferences')
        .eq('id', user.id)
        .maybeSingle()

      if (cancelled) return

      if (error) {
        console.error('Could not check quiz history:', error)
        restoreNavigation()
        setQuizReady(true)
        return
      }

      const completedQuiz = Boolean(
        data?.reading_preferences &&
          Object.keys(data.reading_preferences).length > 0
      )

      const draft = await getIncompleteQuizProgress(user.id, {
        client: supabase
      })

      if (cancelled) return

      setSavedQuizProgress(
        draft
          ? { step: draft.current_step === 2 ? 2 : 1, answers: draft.answers || {} }
          : { step: 0, answers: data?.reading_preferences || {} }
      )

      if (draft || completedQuiz || readSkippedQuiz(user.id)) {
        restoreNavigation()
      } else {
        setCurrentBook(null)
        setView('quiz')
      }
      setQuizReady(true)
    }

    checkQuizHistory()

    return () => {
      cancelled = true
    }
  }, [user?.id, initializing])

  const handleLogout = async () => {
    await logout()
    setPublicProfileId(null)
    sessionStorage.removeItem(bookStorageKey(user.id))
    setCurrentBook(null)
    window.history.replaceState({}, '', '/')
    setView('login')
  }

  const [profileReset, setProfileReset] = useState(0)

  const goTo = (nextView) => {
    if (nextView === 'profile') {
      setProfileReset(value => value + 1)
    }
    setPublicProfileId(null)
    setCurrentBook(null)
    setView(nextView)
    setNavigationDepth(0)
    const route = PAGE_ROUTES[nextView]
    if (route && window.location.pathname !== route) {
      window.history.pushState({ userId: user?.id, looseleafDepth: 0 }, '', route)
    }
  }

  const openBook = (book) => {
    const id = getBookId(book)
    if (!book || !id || !user?.id) return

    try {
      const key = bookStorageKey(user.id)
      const books = JSON.parse(
        sessionStorage.getItem(key) || '{}'
      )
      books[id] = book
      sessionStorage.setItem(key, JSON.stringify(books))
    } catch (error) {
      console.error('Could not cache book:', error)
    }

    const route = `/book/${encodeURIComponent(id)}`
    const nextDepth = window.location.pathname === route
      ? navigationDepth
      : navigationDepth + 1
    if (window.location.pathname !== route) {
      window.history.pushState(
        { looseleafBack: true, userId: user.id, looseleafDepth: nextDepth, looseleafOrigin: view }, '', route
      )
    }
    setPublicProfileId(null)
    setCurrentBook(book)
    setNavigationDepth(nextDepth)
  }

  const openPublicProfile = (profileId) => {
    if (!profileId || !user?.id) return

    const route = `/reader/${encodeURIComponent(profileId)}`
    const nextDepth = navigationDepth + 1
    if (window.location.pathname !== route) {
      window.history.pushState(
        { looseleafBack: true, userId: user.id, looseleafDepth: nextDepth, looseleafOrigin: view }, '', route
      )
    }

    setCurrentBook(null)
    setPublicProfileId(profileId)
    setNavigationDepth(nextDepth)
  }

  const returnToOrigin = () => {
    const state = window.history.state
    if (
      state?.looseleafBack &&
      state.userId === user?.id &&
      PAGE_ROUTES[state.looseleafOrigin] &&
      Number.isInteger(state.looseleafDepth) &&
      state.looseleafDepth > 0
    ) {
      window.history.go(-state.looseleafDepth)
      return
    }

    const originView = view === 'reset' ? 'home' : view
    const route = PAGE_ROUTES[originView] || PAGE_ROUTES.home
    setPublicProfileId(null)
    setCurrentBook(null)
    setNavigationDepth(0)
    setView(originView)
    window.history.replaceState(
      { userId: user?.id, looseleafDepth: 0 }, '', route
    )
  }

  const navigateBack = () => {
    const state = window.history.state

    if (state?.looseleafBack && state.userId === user?.id) {
      window.history.back()
    } else {
      returnToOrigin()
    }
  }

  useEffect(() => {
    if (!user?.id || !quizReady || view === 'quiz') return

    const handlePopState = () => {
      const book = readSavedBook(user.id)
      const profileId = readPublicProfileId()
      const savedDepth = Number(window.history.state?.looseleafDepth)
      setPublicProfileId(profileId)
      setCurrentBook(book)
      setView(getNavigationView(user.id))
      setNavigationDepth(savedDepth || (book || profileId ? 1 : 0))

      if (!book && window.location.pathname.startsWith('/book/')) {
        window.history.replaceState({}, '', '/home')
      }
    }

    window.addEventListener('popstate', handlePopState)
    return () => {
      window.removeEventListener('popstate', handlePopState)
    }
  }, [user?.id, quizReady, view])

  if (initializing || (user && !quizReady && view !== 'reset')) {
    return (
      <main style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#fdf8f3' }}>
        <p style={{ color: '#5b3113', fontFamily: 'Georgia, serif' }}>Loading LooseLeaf...</p>
      </main>
    )
  }

  if (view === 'reset') {
    return (
      <main>
        <ResetPassword />
      </main>
    )
  }

  if (!user) {
    return (
      <main>
        {view === 'create' ? (
          <CreateAccount onNavigateToLogin={() => setView('login')} />
        ) : view === 'forgot' ? (
          <ForgotPassword onNavigateToLogin={() => setView('login')} />
        ) : (
          <Login
            onNavigateToCreateAccount={() => setView('create')}
            onNavigateToForgotPassword={() => setView('forgot')}
          />
        )}
      </main>
    )
  }

  if (publicProfileId && view !== 'quiz') {
    const originLabel = ORIGIN_PAGE_LABELS[view] || 'original page'

    return (
      <main>
        <div className="app-content">
          <UserProfile
            key={publicProfileId}
            userId={publicProfileId}
            onBack={navigateBack}
            onReturnToOriginalBook={returnToOrigin}
            navigationDepth={navigationDepth}
            originLabel={originLabel}
            onSelectBook={openBook}
          />

          <BottomNavigation view={null} goTo={goTo} />
        </div>
      </main>
    )
  }


  if (currentBook) {
    const originLabel = ORIGIN_PAGE_LABELS[view] || 'original page'

    return (
      <main>
        <div className="app-content">
          <BookDetail
            key={getBookId(currentBook)}
            onViewProfile={openPublicProfile}
            book={currentBook}
            user={user}
            onBack={navigateBack}
            onReturnToOriginalBook={returnToOrigin}
            navigationDepth={navigationDepth}
            originLabel={originLabel}
            onUpdateStatus={(book, status) => {
              console.log(`Updated ${book?.title} to status: ${status}`)
            }}
          />

          <BottomNavigation view={null} goTo={goTo} />
        </div>
      </main>
    )
  }


  return (
    <main>
      <div className="app-content">
        {view === 'home' ? (
          <Home
            user={user}
            skippedQuiz={readSkippedQuiz(user.id)}
            onRetakeQuiz={() => {
              setIsRetakingQuiz(true)
              setView('quiz')
            }}
            onNavigateToSearch={() => goTo('search')}
            onNavigateToTimer={() => goTo('timer')}
            onSelectBook={openBook}
          />
        ) : view === 'search' ? (
          <Search onSelectBook={openBook} />
        ) : view === 'profile' ? (
          <Profile
            profileReset={profileReset}
            darkMode={darkMode}
            setDarkMode={setDarkMode}
            user={user}
            logout={handleLogout}
            onSelectBook={openBook}
          />
        ) : view === 'timer' ? (
          <ReadingTimer key={user.id} user={user} />
        ) : view === 'reviews-preview' ? (
          <ReviewsPreview />
        ) : (
          <Quiz
            key={user.id}
            user={user}
            isRetake={isRetakingQuiz}
            savedProgress={savedQuizProgress}
            onProgressSaved={(progress) => {
              setSavedQuizProgress(progress)
            }}
            onExit={() => {
              setIsRetakingQuiz(false)
              goTo('home')
            }}
            onSkip={() => {
              setIsRetakingQuiz(false)
              localStorage.setItem(skippedQuizKey(user.id), 'true')
              goTo('home')
            }}
            onComplete={(answers) => {
              setSavedQuizProgress({ step: 0, answers })
              setIsRetakingQuiz(false)
              localStorage.removeItem(skippedQuizKey(user.id))
              goTo('home')
            }}
          />
        )}

        {view !== 'quiz' && (
          <BottomNavigation view={view} goTo={goTo} />
          )}
      </div>
    </main>
  )
}

export default App
