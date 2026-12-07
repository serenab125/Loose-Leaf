import AppIcon from "../../components/Icons/AppIcon.jsx";
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../supabaseClient';
import { fetchUserShelvesWithBooks } from '../../services/shelfService';
import BackNavigationButton from '../../components/Navigation/BackNavigationButton';
import './UserProfile.css';
import styles from '../Profile/Profile.module.css';

const PROFILE_PHOTO_BUCKET = 'profile_images';

const publicPhotoUrl = (photoObject) => {
  if (!photoObject) return '';
  return supabase.storage.from(PROFILE_PHOTO_BUCKET).getPublicUrl(photoObject)
    .data.publicUrl || '';
};

function BookTiles({ books, emptyMessage, onSelectBook }) {
  if (!books.length) {
    return <p className="public-profile-empty-books">{emptyMessage}</p>;
  }

  return (
    <div className="public-profile-books public-profile-centered-books">
      {books.map((book, index) => {
        const title = book.title || 'Untitled book';
        const cover = book.cover_url || book.coverUrl || book.cover;

        return (
          <button
            type="button"
            className={styles.previewBook}
            key={book.id || `${book.book_id || book.open_library_id || title}-${index}`}
            onClick={() => onSelectBook?.({
              ...book,
              bookId: book.book_id || book.bookId || book.id || book.open_library_id,
              id: book.book_id || book.bookId || book.id || book.open_library_id,
              coverUrl: cover,
            })}
            aria-label={`Open ${title}`}
            disabled={!onSelectBook}
            title={title}
          >
            {cover ? (
              <img src={cover} alt={`Cover of ${title}`} loading="lazy" />
            ) : (
              <div className="public-profile-book-cover" aria-label={title}>
                <span aria-hidden="true">{title}</span>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default function UserProfile({
  userId,
  onBack,
  onReturnToOriginalBook,
  onSelectBook,
  navigationDepth = 1,
  originLabel = 'original page',
}) {
  const [profile, setProfile] = useState(null);
  const [shelves, setShelves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [shelvesError, setShelvesError] = useState('');
  const [activeShelfId, setActiveShelfId] = useState(
    () => window.history.state?.looseleafShelfId || null
  );

  const selectShelf = (shelfId) => {
    window.history.replaceState(
      { ...window.history.state, looseleafShelfId: shelfId },
      '',
      window.location.href
    );
    setActiveShelfId(shelfId);
  };

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [activeShelfId]);

  useEffect(() => {
    let cancelled = false;

    async function loadPublicProfile() {
      setLoading(true);
      setProfile(null);
      setShelves([]);
      setProfileError('');
      setShelvesError('');

      const [profileResult, shelvesResult] = await Promise.allSettled([
        supabase.rpc('get_public_profiles', { p_user_ids: [userId] }),
        fetchUserShelvesWithBooks(userId),
      ]);

      if (cancelled) return;

      if (profileResult.status === 'fulfilled' && !profileResult.value.error) {
        const row = profileResult.value.data?.[0] || null;
        if (row) setProfile(row);
        else setProfileError('This public profile could not be found.');
      } else {
        console.error(
          'Could not load public profile:',
          profileResult.status === 'rejected'
            ? profileResult.reason
            : profileResult.value.error
        );
        setProfileError('This profile could not be loaded right now.');
      }

      if (shelvesResult.status === 'fulfilled') {
        setShelves(shelvesResult.value || []);
      } else {
        console.error('Could not load public shelves:', shelvesResult.reason);
        setShelvesError('This reader’s shelves and reads could not be loaded right now.');
      }

      setLoading(false);
    }

    if (userId) loadPublicProfile();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const displayName = profile?.full_name?.trim() || 'Reader';
  const photoUrl = publicPhotoUrl(profile?.photo_object);
  const initials = useMemo(
    () => displayName.split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase(),
    [displayName]
  );
  const visibleShelves = shelves
    .filter(shelf => (shelf.books || []).length > 0)
    .sort((a, b) => {
      const priority = name => {
        const value = (name || '').trim().toLowerCase();
        if (value === 'top 4 favorites') return 0;
        if (value === 'current reads') return 1;
        if (value === 'finished') return 2;
        if (value === 'did not finish') return 3;
        return 4;
      };
      return priority(a.name) - priority(b.name);
    });

  const activeShelf = shelves.find((shelf) => shelf.id === activeShelfId) || null;
  const handleReturnToOriginalBook = onReturnToOriginalBook || onBack;
  const handleBackOne = () => {
    if (activeShelfId) selectShelf(null);
    else onBack?.();
  };

  return (
    <main className="public-profile-page">
      <header className="public-profile-header">
        <BackNavigationButton
          depth={navigationDepth + (activeShelf ? 1 : 0)}
          originLabel={originLabel}
          onBackOne={handleBackOne}
          onReturnToOrigin={handleReturnToOriginalBook}
        />

        <span className="public-profile-header-spacer" aria-hidden="true" />
      </header>

      {!userId ? (
        <section className="public-profile-error" role="alert">
          <p>No reader profile was selected.</p>
          <button type="button" onClick={onBack}>Return to book</button>
        </section>
      ) : loading ? (
        <p className="public-profile-message" role="status">Loading profile…</p>
      ) : profileError ? (
        <section className="public-profile-error" role="alert">
          <p>{profileError}</p>
          <button type="button" onClick={onBack}>Return to book</button>
        </section>
      ) : activeShelf ? (
        <section className="public-profile-shelf-detail" aria-labelledby="public-profile-active-shelf-title">
          <div className="public-profile-shelf-summary">
            <h2 id="public-profile-active-shelf-title">
              {activeShelf.name || 'Untitled Shelf'}
            </h2>
            <p>
              {(activeShelf.books || []).length}{' '}
              {(activeShelf.books || []).length === 1 ? 'book' : 'books'}
            </p>

          </div>

          {(activeShelf.books || []).length ? (
            <div className="public-profile-shelf-book-list">
              {activeShelf.books.map((book, index) => {
                const title = book.title || 'Untitled book';
                const cover = book.cover_url || book.coverUrl || book.cover;
                const key = book.book_id || book.bookId || book.id || `${title}-${index}`;
                const selectedBook = {
                  ...book,
                  bookId: book.book_id || book.bookId || book.id || book.open_library_id,
                  id: book.book_id || book.bookId || book.id || book.open_library_id,
                  coverUrl: cover,
                };

                return (
                  <button
                    type="button"
                    className="public-profile-shelf-book-row"
                    key={key}
                    onClick={() => onSelectBook?.(selectedBook, navigationDepth + 2)}
                    disabled={!onSelectBook}
                    aria-label={`Open ${title}`}
                  >
                    <span className="public-profile-shelf-book-cover">
                      <span aria-hidden="true">{title}</span>
                      {cover && <img src={cover} alt="" loading="lazy" />}
                    </span>
                    <span className="public-profile-shelf-book-info">
                      <span className="public-profile-shelf-book-title">{title}</span>
                      <span className="public-profile-shelf-book-author">
                        {book.author || 'Unknown author'}
                      </span>
                    </span>
                    <span className="public-profile-shelf-book-chevron" aria-hidden="true">›</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="public-profile-empty">No books on this shelf yet.</p>
          )}
        </section>
      ) : (
        <>
          <section className="public-profile-intro">
            {photoUrl ? (
              <img className="public-profile-avatar" src={photoUrl} alt={`${displayName}'s profile`} />
            ) : (
              <div className="public-profile-avatar public-profile-initials" aria-hidden="true">
                {initials || 'R'}
              </div>
            )}
            <h2>{displayName}</h2>
            {profile?.bio?.trim() && <p>{profile.bio.trim()}</p>}
          </section>

          <section className="public-profile-section" aria-labelledby="public-shelves-title">
            <div className="public-profile-section-heading public-profile-section-label">
              <h2 id="public-shelves-title">Shelves</h2>
              <span className="public-profile-count-badge">{visibleShelves.length}</span>
            </div>
            {shelvesError ? (
              <p className="public-profile-message" role="alert">{shelvesError}</p>
            ) : visibleShelves.length === 0 ? (
              <p className="public-profile-empty">No books shared yet.</p>
            ) : (
              <div className="public-profile-shelf-list">
                {visibleShelves.map((shelf) => {
                  const books = shelf.books || [];
                  const isFavorite = /favorite/i.test(shelf.name || '');
                  return (
                    <section className={styles.shelfPreview} key={shelf.id}>
                      <button
                        type="button"
                        className={styles.previewHeader}
                        onClick={() => selectShelf(shelf.id)}
                        aria-label={`Open ${shelf.name || 'Untitled Shelf'}, ${books.length} ${books.length === 1 ? 'book' : 'books'}`}
                      >
                        <span className={styles.previewName}>
                          {shelf.name || 'Untitled Shelf'}
                        </span>
                        <span className={styles.previewFlower} aria-hidden="true"><AppIcon name="flower" /></span>
                        <span className={styles.previewCount}>
                          {books.length} {books.length === 1 ? 'book' : 'books'} ›
                        </span>
                      </button>
                      <div className={`${styles.previewBooks} ${isFavorite ? styles.favoritesBg : styles.currentReadsBg}`}>
                        <BookTiles
                          books={books}
                          emptyMessage="No books on this shelf yet."
                          onSelectBook={(book) => onSelectBook?.(book, navigationDepth + 1)}
                        />
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
