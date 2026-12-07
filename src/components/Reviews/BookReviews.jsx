import AppIcon from "../Icons/AppIcon.jsx";
import ExpandableReviewText from './ExpandableReviewText';

import { useState } from 'react';
import './BookReviews.css';
import CompatibilityLabel from './CompatibilityLabel';

export default function BookReviews({
  reviews = [],
  loading = false,
  error = null,
  currentUserId = null,
  onEdit,
  onDelete,
  onViewProfile,
}) {
  const [category, setCategory] = useState('Analytical');
  const [sortOrder, setSortOrder] = useState('high');
  const [revealedSpoilers, setRevealedSpoilers] = useState([]);

  const ownReview = reviews.find(
    (review) =>
      currentUserId != null &&
      String(review.userId) === String(currentUserId)
  );

  const filteredReviews = reviews
    .filter(
      (review) =>
        review !== ownReview &&
        review.classification?.toLowerCase() ===
          category.toLowerCase()
    )
    .sort((a, b) =>
      sortOrder === 'high'
        ? (b.rating ?? 0) - (a.rating ?? 0)
        : (a.rating ?? 0) - (b.rating ?? 0)
    );

  const renderReview = (review) => {
    const isOwner =
      currentUserId != null &&
      String(review.userId) === String(currentUserId);

    return (
      <article
        key={review.id}
        className={`review-card ${
          isOwner ? 'own-review' : ''
        } ${review.classification?.toLowerCase() || ''}`}
      >
        <div className="review-card-header">
          <button
            type="button"
            className="review-avatar review-profile-link"
            aria-label={`View ${review.authorName || review.username || 'reader'}'s profile`}
            onClick={() => onViewProfile?.(review.userId)}
            disabled={!review.userId || !onViewProfile}
          >
            {review.authorPhotoUrl ? (
              <img src={review.authorPhotoUrl} alt="" />
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 20v-1.5a7 7 0 0 1 14 0V20" />
              </svg>
            )}
          </button>

          <div className="review-author">
            <button
              type="button"
              className="review-profile-name"
              onClick={() => onViewProfile?.(review.userId)}
              disabled={!review.userId || !onViewProfile}
            >
              {review.authorName ||
                review.username ||
                'Anonymous Reader'}
            </button>

            {isOwner ? (
              <span className="your-review-label">
                YOUR REVIEW
              </span>
            ) : (
              <CompatibilityLabel score={review.compatibilityScore} />
            )}
          </div>

          {isOwner && (
            <div className="review-actions">
              <button
                type="button"
                aria-label="Edit review"
                onClick={() => onEdit?.(review)}
                disabled={!onEdit}
              >
                <AppIcon name="pencil" />
              </button>

              <button
                type="button"
                aria-label="Delete review"
                onClick={() => onDelete?.(review)}
                disabled={!onDelete}
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 6h18" />
                  <path d="M8 6V4h8v2" />
                  <path d="M19 6l-1 14H6L5 6" />
                  <path d="M10 10v7" />
                  <path d="M14 10v7" />
                </svg>
              </button>
            </div>
          )}
        </div>

        <div
          className="review-stars"
          aria-label={`${review.rating ?? 0} out of 5 stars`}
        >
          {Array.from({ length: 5 }, (_, index) => {
            const fill = Math.max(
              0,
              Math.min(
                100,
                ((review.rating ?? 0) - index) * 100
              )
            );

            return (
              <span
                key={index}
                style={{
                  position: 'relative',
                  display: 'inline-block',
                  lineHeight: 1,
                }}
              >
                <span aria-hidden="true">☆</span>
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: `${fill}%`,
                    overflow: 'hidden',
                    whiteSpace: 'nowrap',
                  }}
                >
                  ★
                </span>
              </span>
            );
          })}

          {isOwner && (
            <small>{review.classification}</small>
          )}
        </div>

        {review.includesSpoilers &&
        !isOwner &&
        !revealedSpoilers.includes(review.id) ? (
          <div className="review-spoiler-warning">
            <p>This review contains spoilers.</p>
            <button
              type="button"
              onClick={() =>
                setRevealedSpoilers((previous) => [
                  ...previous,
                  review.id,
                ])
              }
            >
              Reveal Spoiler
            </button>
          </div>
        ) : (
          <ExpandableReviewText text={review.text} className="review-text" />
        )}
      </article>
    );
  };

  return (
    <section className="book-reviews">
      {loading ? (
        <p className="review-message">
          Loading reviews...
        </p>
      ) : error ? (
        <p className="review-message" role="alert">
          Reviews could not be loaded. Please try again.
        </p>
      ) : (
        <>
          {/* Your review stays above the filters */}
          {ownReview && (
            <div className="review-list own-review-list">
              {renderReview(ownReview)}
            </div>
          )}

          {/* Filters only affect other users' reviews */}
          <div className="review-controls">
            <div className="review-toggle">
              <button
                type="button"
                className={
                  category === 'Analytical' ? 'selected' : ''
                }
                onClick={() => setCategory('Analytical')}
                aria-pressed={category === 'Analytical'}
              >
                Analytical
              </button>

              <button
                type="button"
                className={`toggle-switch ${
                  category === 'Casual' ? 'casual' : ''
                }`}
                onClick={() =>
                  setCategory(
                    category === 'Analytical'
                      ? 'Casual'
                      : 'Analytical'
                  )
                }
                aria-label="Switch review category"
              >
                <span />
              </button>

              <button
                type="button"
                className={
                  category === 'Casual' ? 'selected' : ''
                }
                onClick={() => setCategory('Casual')}
                aria-pressed={category === 'Casual'}
              >
                Casual
              </button>
            </div>

            <div className="review-sort">
              <button
                type="button"
                className={
                  sortOrder === 'low' ? 'selected' : ''
                }
                onClick={() => setSortOrder('low')}
              >
                Lowest to Highest
              </button>

              <button
                type="button"
                className={
                  sortOrder === 'high' ? 'selected' : ''
                }
                onClick={() => setSortOrder('high')}
              >
                Highest to Lowest
              </button>
            </div>
          </div>

          {reviews.length === 0 ? (
            <p className="review-message">
              No reviews available for this book yet.
            </p>
          ) : filteredReviews.length === 0 ? (
            <p className="review-message">
              No {category.toLowerCase()} reviews available.
            </p>
          ) : (
            <div className="review-list">
              {filteredReviews.map(renderReview)}
            </div>
          )}
        </>
      )}
    </section>
  );
}
