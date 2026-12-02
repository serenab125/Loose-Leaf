import { useState } from 'react';
import './ExpandableReviewText.css';

export default function ExpandableReviewText({
  text,
  className = '',
  limit = 250
}) {
  const [expanded, setExpanded] = useState(false);

  const content = String(text ?? '').trim();
  const isLong = content.length > limit;

  const preview = content.slice(0, limit);
  const lastSpace = preview.lastIndexOf(' ');

  const shortened = lastSpace > limit * 0.8
    ? preview.slice(0, lastSpace)
    : preview;

  if (!content) return null;

  return (
    <div className="expandable-review">
      <p className={`${className} expandable-review-content`}>
        {isLong && !expanded
          ? `${shortened.trimEnd()}…`
          : content}
      </p>

      {isLong && (
        <button
          type="button"
          className="expandable-review-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded(previous => !previous)}
        >
          {expanded ? 'See Less' : 'See More'}
        </button>
      )}
    </div>
  );
}
