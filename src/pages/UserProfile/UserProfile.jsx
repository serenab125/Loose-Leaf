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

function BookTiles({ books, emptyMessage }) {
  if (!books.length) {
    return <p className="public-profile-empty-books">{emptyMessage}</p>;
  }

  return (
    <div className="public-profile-books">
      {books.map((book, index) => {
        const title = book.title || 'Untitled book';
        const cover = book.cover_url || book.coverUrl || book.cover;

        return (
          <article
            className="public-profile-book"
            key={book.id || `${book.book_id || book.open_library_id || title}-${index}`}
            aria-label={title}
            title={title}
          >
            {cover ? (
              <img src={cover} alt={`Cover of ${title}`} loading="lazy" />
            ) : (
              <div className="public-profile-book-cover" aria-label={title}>
                <span aria-hidden="true">{title}</span>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

export default function UserProfile({ userId, onBack }) {
  const [profile, setProfile] = useState(null);
  const [shelves, setShelves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [shelvesError, setShelvesError] = useState('');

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
    else {
      setProfileError('No reader profile was selected.');
      setLoading(false);
    }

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

  return (
    <main className="public-profile-page">
      <header className="public-profile-header">
        <button
          type="button"
          className="public-profile-back"
          onClick={onBack}
          aria-label="Go back to the book page"
        >
          <span aria-hidden="true">←</span> Back to book
        </button>
        <h1 className="public-profile-title">Profile</h1>
        <button
          type="button"
          className="public-profile-original-book"
          onClick={onBack}
          aria-label="Return to the original book page"
          title="Return to the original book page"
        >
          <span aria-hidden="true">↶</span>
          <span>Original book</span>
        </button>
      </header>

      {loading ? (
        <p className="public-profile-message" role="status">Loading profile…</p>
      ) : profileError ? (
        <section className="public-profile-error" role="alert">
          <p>{profileError}</p>
          <button type="button" onClick={onBack}>Return to book</button>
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
            <div className="public-profile-section-heading">
              <h2 id="public-reads-title">Reads</h2>
              <span className="public-profile-flower" aria-hidden="true">❀</span>
              <span className="public-profile-count">
                {finishedBooks.length} {finishedBooks.length === 1 ? 'book' : 'books'} ›
              </span>
            </div>
            {shelvesError ? (
              <p className="public-profile-message" role="alert">{shelvesError}</p>
            ) : (
              <div className="public-profile-shelf public-profile-favorites-bg">
                <BookTiles books={finishedBooks} emptyMessage="No finished reads yet." />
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
                      <div className="public-profile-section-heading">
                        <h3 className="public-profile-shelf-pill">{shelf.name || 'Untitled Shelf'}</h3>
                        <span className="public-profile-flower" aria-hidden="true">❀</span>
                        <span className="public-profile-count">
                          {books.length} {books.length === 1 ? 'book' : 'books'} ›
                        </span>
                      </div>
                      <div className={`public-profile-shelf ${isFavorite ? 'public-profile-favorites-bg' : 'public-profile-current-reads-bg'}`}>
                        <BookTiles books={books} emptyMessage="No books on this shelf yet." />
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
