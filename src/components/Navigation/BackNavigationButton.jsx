import { useEffect, useRef, useState } from 'react';
import './BackNavigationButton.css';

export default function BackNavigationButton({
  depth = 1,
  originLabel = 'original page',
  onBackOne,
  onReturnToOrigin,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const canChooseDestination = depth > 1;

  useEffect(() => {
    if (!isOpen) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);

    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const handleArrowClick = () => {
    if (canChooseDestination) {
      setIsOpen((open) => !open);
    } else {
      onReturnToOrigin?.();
    }
  };

  const choose = (callback) => {
    setIsOpen(false);
    callback?.();
  };

  return (
    <div className="back-navigation" ref={containerRef}>
      <button
        ref={buttonRef}
        type="button"
        className="back-navigation-arrow"
        onClick={handleArrowClick}
        aria-label={
          canChooseDestination
            ? 'Back to...'
            : `Previous Page: ${originLabel}`
        }
        aria-haspopup={canChooseDestination ? 'menu' : undefined}
        aria-expanded={canChooseDestination ? isOpen : undefined}
        title={
          canChooseDestination
            ? 'Back to...'
            : `Previous Page: ${originLabel}`
        }
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
      </button>

      {isOpen && canChooseDestination && (
        <div className="back-navigation-menu" role="menu">
          <button
            type="button"
            role="menuitem"
            onClick={() => choose(onBackOne)}
          >
            Previous Page
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => choose(onReturnToOrigin)}
          >
            {originLabel}
          </button>
        </div>
      )}
    </div>
  );
}