import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../supabaseClient';
import { fetchUserShelvesWithBooks } from '../../services/shelfService';
import './UserProfile.css';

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
    <div className="public-profile-books">
      {books.map((book, index) => {
        const title = book.title || 'Untitled book';
        const cover = book.cover_url || book.coverUrl || book.cover;

        return (
          <button
            type="button"
            className="public-profile-book"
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
}) {
  const [profile, setProfile] = useState(null);
  const [shelves, setShelves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [shelvesError, setShelvesError] = useState('');
  const [activeShelfId, setActiveShelfId] = useState(null);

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
  const finishedShelf = shelves.find(
    (shelf) => shelf.name?.trim().toLowerCase() === 'finished'
  );
  const finishedBooks = finishedShelf?.books || [];
  const activeShelf = shelves.find((shelf) => shelf.id === activeShelfId) || null;
  const handleReturnToOriginalBook = onReturnToOriginalBook || onBack;

  return (
    <main className="public-profile-page">
      <header className="public-profile-header">
        {activeShelf ? (
          <button
            type="button"
            className="public-profile-back"
            onClick={() => setActiveShelfId(null)}
            aria-label="Back to this reader's profile"
          >
            <span aria-hidden="true">←</span> Back to profile
          </button>
        ) : (
          <button
            type="button"
            className="public-profile-back"
            onClick={onBack}
            aria-label="Go back to the book page"
          >
            <span aria-hidden="true">←</span> Back to book
          </button>
        )}
        <h1 className="public-profile-title">Profile</h1>
        <button
          type="button"
          className="public-profile-original-book"
          onClick={handleReturnToOriginalBook}
          aria-label="Return to the original book page"
          title="Return to the original book page"
        >
          <span aria-hidden="true">↶</span>
          <span>Original book</span>
        </button>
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
            {activeShelf.description && <p>{activeShelf.description}</p>}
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
                    onClick={() => onSelectBook?.(selectedBook)}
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
            <p>{profile?.bio?.trim() || 'No bio added yet.'}</p>
          </section>

          <section className="public-profile-section" aria-labelledby="public-reads-title">
            <button
              type="button"
              className="public-profile-section-heading public-profile-heading-button"
              onClick={() => finishedShelf && setActiveShelfId(finishedShelf.id)}
              disabled={!finishedShelf}
              aria-label={`Open reads shelf, ${finishedBooks.length} ${finishedBooks.length === 1 ? 'book' : 'books'}`}
            >
              <span className="public-profile-heading-pill" id="public-reads-title">Reads</span>
              <span className="public-profile-flower" aria-hidden="true">❀</span>
              <span className="public-profile-count">
                {finishedBooks.length} {finishedBooks.length === 1 ? 'book' : 'books'} ›
              </span>
            </button>
            {shelvesError ? (
              <p className="public-profile-message" role="alert">{shelvesError}</p>
            ) : (
              <div className="public-profile-shelf public-profile-favorites-bg">
                <BookTiles
                  books={finishedBooks}
                  emptyMessage="No finished reads yet."
                  onSelectBook={onSelectBook}
                />
              </div>
            )}
          </section>

          <section className="public-profile-section" aria-labelledby="public-shelves-title">
            <div className="public-profile-section-heading public-profile-section-label">
              <h2 id="public-shelves-title">Shelves</h2>
              <span className="public-profile-count-badge">{shelves.length}</span>
            </div>
            {shelvesError ? (
              <p className="public-profile-message" role="alert">{shelvesError}</p>
            ) : shelves.length === 0 ? (
              <p className="public-profile-empty">This reader has no shelves yet.</p>
            ) : (
              <div className="public-profile-shelf-list">
                {shelves.map((shelf) => {
                  const books = shelf.books || [];
                  const isFavorite = /favorite/i.test(shelf.name || '');
                  return (
                    <section className="public-profile-shelf-preview" key={shelf.id}>
                      <button
                        type="button"
                        className="public-profile-section-heading public-profile-heading-button"
                        onClick={() => setActiveShelfId(shelf.id)}
                        aria-label={`Open ${shelf.name || 'Untitled Shelf'}, ${books.length} ${books.length === 1 ? 'book' : 'books'}`}
                      >
                        <span className="public-profile-heading-pill public-profile-shelf-pill">
                          {shelf.name || 'Untitled Shelf'}
                        </span>
                        <span className="public-profile-flower" aria-hidden="true">❀</span>
                        <span className="public-profile-count">
                          {books.length} {books.length === 1 ? 'book' : 'books'} ›
                        </span>
                      </button>
                      <div className={`public-profile-shelf ${isFavorite ? 'public-profile-favorites-bg' : 'public-profile-current-reads-bg'}`}>
                        <BookTiles
                          books={books}
                          emptyMessage="No books on this shelf yet."
                          onSelectBook={onSelectBook}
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
