import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../supabaseClient';
import { fetchUserShelvesWithBooks } from '../../services/shelfService';
import './UserProfile.css';
import styles from '../Profile/Profile.module.css';

const PROFILE_PHOTO_BUCKET = 'profile_images';

const publicPhotoUrl = (photoObject) => {
  if (!photoObject) return '';
  return supabase.storage.from(PROFILE_PHOTO_BUCKET).getPublicUrl(photoObject)
    .data.publicUrl || '';
};

function ShelfPreview({ shelf, onSelectBook }) {
  const books = shelf.books || [];
  const isFavorite = /favorite/i.test(shelf.name || '');

  if (!books.length) return null;

  return (
    <section className={styles.shelfPreview}>
      <div className={styles.previewHeader}>
        <span className={styles.previewName}>
          {shelf.name || 'Untitled Shelf'}
        </span>
        <span className={styles.previewFlower}>❀</span>
        <span className={styles.previewCount}>
          {books.length} {books.length === 1 ? 'book' : 'books'}
        </span>
      </div>

      <div className={`${styles.previewBooks} ${
        isFavorite ? styles.favoritesBg : styles.currentReadsBg
      }`}>
        {books.map((book, index) => (
          <button
            type="button"
            key={book.id || book.book_id || index}
            className={styles.previewBook}
            title={book.title}
            aria-label={`Open ${book.title}`}
            onClick={() => onSelectBook?.({
              ...book,
              bookId: book.book_id || book.bookId || book.id,
              id: book.book_id || book.bookId || book.id,
              coverUrl: book.cover_url || book.coverUrl || book.cover,
            })}
          >
            <span>{book.title}</span>
            {(book.cover_url || book.coverUrl || book.cover) && (
              <img
                src={book.cover_url || book.coverUrl || book.cover}
                alt={book.title}
                loading="lazy"
                onError={e => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            )}
          </button>
        ))}
      </div>
    </section>
  );
}

export default function UserProfile({ userId, onBack, onSelectBook }) {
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
  useEffect(() => {
    if (!loading) {
      document.querySelector('.public-reader-profile')
        ?.scrollIntoView({ block: 'start' });
    }
  }, [userId, loading]);

  const visibleShelves = shelves.filter(
    shelf => shelf.books?.length > 0
  );

  return (
    <div className={`${styles.profileContainer} public-reader-profile`}>
      <div className={styles.mainView}>
        <header className="public-reader-header">
          <button
            type="button"
            className="public-reader-back"
            onClick={onBack}
          >
            ← Back to book
          </button>
          <h1 className={styles.profileTitle}>Profile</h1>
        </header>

        {loading ? (
          <p role="status">Loading profile…</p>
        ) : profileError ? (
          <p role="alert">{profileError}</p>
        ) : (
          <>
            <div className={styles.userInfoCard}>
              <div className={styles.avatarWrapper}>
                {photoUrl ? (
                  <div className={styles.avatarImageWrap}>
                    <img
                      src={photoUrl}
                      alt={`${displayName}'s profile`}
                      className={styles.avatarImage}
                    />
                  </div>
                ) : (
                  <div className={styles.avatarCircle}>
                    {initials || 'R'}
                  </div>
                )}
              </div>

              <h2 className={styles.userName}>
                {displayName}
              </h2>

              {profile?.bio?.trim() && (
                <p className={styles.userBio}>
                  {profile.bio}
                </p>
              )}
            </div>

            <section className={styles.shelfSection}>
              {shelvesError ? (
                <p role="alert">{shelvesError}</p>
              ) : visibleShelves.length ? (
                <div className={styles.shelvesList}>
                  {visibleShelves.map(shelf => (
                    <ShelfPreview
                      key={shelf.id}
                      shelf={shelf}
                      onSelectBook={onSelectBook}
                    />
                  ))}
                </div>
              ) : (
                <p className="public-reader-empty">
                  No books shared yet.
                </p>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
