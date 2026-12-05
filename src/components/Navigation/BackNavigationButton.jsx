
import './BackNavigationButton.css';

export default function BackNavigationButton({
  onBackOne,
  onReturnToOrigin,
}) {
  return (
    <div className="back-navigation">
      <button
        type="button"
        className="back-navigation-arrow"
        onClick={() => {
          if (onBackOne) {
            onBackOne();
          } else {
            onReturnToOrigin?.();
          }
        }}
        aria-label="Go back"
        title="Go back"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
      </button>
    </div>
  );
}
