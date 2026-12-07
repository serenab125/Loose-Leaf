import AppIcon from "../components/Icons/AppIcon.jsx";
import { useEffect, useState } from 'react';
import { fetchSmartRecommendations } from '../services/recommendationService';
import HomeCarousel from './HomeCarousel';
import styles from './Home.module.css';

const recommendationCache = new Map();


export function Home({
  user,
  onRetakeQuiz,
  onSelectBook,
  onNavigateToSearch,
  onNavigateToTimer,
  skippedQuiz = false,
}) {
  const cacheKey = `${user?.id || 'guest'}:${skippedQuiz}`;

  const [recommendationState, setRecommendationState] = useState({
    key: cacheKey,
    shelves: recommendationCache.get(cacheKey)?.shelves
      || [],
    loading: true,
  });

  const userShelves = recommendationState.key === cacheKey
    ? recommendationState.shelves
    : [];

  const recommendationsLoading =
    recommendationState.key !== cacheKey ||
    recommendationState.loading;

  const [failedCovers, setFailedCovers] = useState(() => new Set());

  useEffect(() => {
    let cancelled = false;

    async function loadRecommendations() {
      if (!user?.id) {
        setRecommendationState({
          key: cacheKey,
          shelves: [],
          loading: false,
        });
        return;
      }

      const cached = recommendationCache.get(cacheKey);

      setRecommendationState({
        key: cacheKey,
        shelves: cached?.shelves || [],
        loading: true,
      });

      try {
        const shelves = await fetchSmartRecommendations(
          user.id,
          (partialShelves) => {
            if (cancelled) return;

            setRecommendationState({
              key: cacheKey,
              shelves: partialShelves,
              loading: true,
            });
          },
          () => cancelled
        );

        if (cancelled) return;

        if (shelves.length) {
          recommendationCache.set(cacheKey, {
            shelves,
            timestamp: Date.now(),
          });
        }

        setRecommendationState({
          key: cacheKey,
          shelves: shelves.length ? shelves : cached?.shelves || [],
          loading: false,
        });
      } catch (error) {
        console.warn('Recommendation loading failed:', error);

        if (!cancelled) {
          setRecommendationState({
            key: cacheKey,
            shelves: cached?.shelves || [],
            loading: false,
          });
        }
      }
    }

    loadRecommendations();

    return () => {
      cancelled = true;
    };
  }, [user?.id, skippedQuiz, cacheKey]);

  const markCoverFailed = (key) => {
    setFailedCovers((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  };

  return (
    <div className={styles.appViewport}>
      <div className={styles.scrollableContent}>
        {/* Angela's LooseLeaf Homepage Header */}
        <header className={styles.brandHeader}>
          <div className={styles.logoWrapper}>
            <span className={styles.leafIcon}><AppIcon name="leaf" /></span>
            <h1 className={styles.brandTitle}>LooseLeaf</h1>
            <span className={styles.leafIcon}><AppIcon name="leaf" /></span>
          </div>
          <div className={styles.headerDivider} />
        </header>

        {/* Serena's Sprint 2 Homepage Carousel */}
        <section className={styles.bannerSection}>
          <HomeCarousel
            user={user}
            recommendedBook={userShelves[0]?.books?.[0] || null}
            recommendationLoading={recommendationsLoading}
            onRetakeQuiz={onRetakeQuiz}
            onNavigateToSearch={onNavigateToSearch}
            onNavigateToTimer={onNavigateToTimer}
            onSelectBook={onSelectBook}
          />
        </section>

        <section className={styles.recommendationsSection}
          aria-busy={recommendationsLoading}>
          {recommendationsLoading && (
            <p className={styles.recommendationLoading}
               role="status">
              Finding books for you...
            </p>
          )}
          {userShelves.map((shelf, index) => (
            <div key={`${shelf.title}-${index}`} className={styles.categoryRow}>
              <h2 className={styles.categoryTitle}>{shelf.title}</h2>
              <div className={styles.bookScrollRow}>
                {shelf.books.map((book, bookIndex) => {
                  const bookKey =
                    book.bookId || book.id || `${shelf.title}-${bookIndex}`;
                  const coverSrc = book.coverUrl || book.cover;
                  const showFallback = !coverSrc || failedCovers.has(bookKey);

                  return (
                    <div
                      key={bookKey}
                      className={styles.bookCard}
                      onClick={() => onSelectBook?.(book)}
                      role="button"
                      tabIndex={0}
                      aria-label={`${book.title}${book.author ? ` by ${book.author}` : ''}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectBook?.(book);
                        }
                      }}
                    >
                      {showFallback ? (
                        <div
                          className={styles.bookCover}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            padding: '10px 8px',
                            background:
                              'linear-gradient(145deg, #efe4d6 0%, #dfd0be 100%)',
                            color: '#5b3113',
                            borderRadius: '10px',
                            boxShadow: '0 4px 10px rgba(91, 49, 19, 0.12)',
                            boxSizing: 'border-box',
                          }}
                        >
                          <span
                            style={{
                              fontFamily: 'Georgia, serif',
                              fontSize: '11px',
                              fontWeight: 700,
                              lineHeight: 1.25,
                              overflow: 'hidden',
                              display: '-webkit-box',
                              WebkitLineClamp: 4,
                              WebkitBoxOrient: 'vertical',
                            }}
                          >
                            {book.title}
                          </span>
                          {book.author && (
                            <span
                              style={{
                                fontSize: '9px',
                                color: '#7c6252',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {book.author}
                            </span>
                          )}
                        </div>
                      ) : (
                        <img
                          src={coverSrc}
                          alt={book.title}
                          loading="lazy"
                          onError={() => markCoverFailed(bookKey)}
                          className={styles.bookCover}
                          style={{
                            objectFit: 'cover',
                            borderRadius: '10px',
                            boxShadow: '0 4px 12px rgba(91, 49, 19, 0.14)',
                            backgroundColor: '#efe4d6',
                          }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}