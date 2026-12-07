export default function AppIcon({ name, size = '1em' }) {
  const icons = {
    leaf: (
      <>
        <path d="M3 19C3 9 12 3 21 3c0 10-6 17-15 17Z"
          fill="currentColor" stroke="none" />
        <path d="M3 22 16 8" stroke="currentColor" />
        <path d="M7 17 16 8" stroke="#fdf8f3"
          strokeWidth="1" />
      </>
    ),
    flower: (
      <>
        {[0, 72, 144, 216, 288].map(angle => (
          <ellipse key={angle} cx="12" cy="6.5"
            rx="3.2" ry="4.5"
            transform={`rotate(${angle} 12 12)`}
            fill="currentColor" stroke="none" />
        ))}
        <circle cx="12" cy="12" r="2.4"
          fill="#fdf8f3" stroke="none" />
      </>
    ),
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        <path d="M12 14v3" />
      </>
    ),
    settings: (
      <>
        <path d="m10 3-.6 2.5-2 .9L5 5.5 3 9l1.8 1.8v2.4L3 15l2 3.5 2.4-.9 2 .9L10 21h4l.6-2.5 2-.9 2.4.9 2-3.5-1.8-1.8v-2.4L21 9l-2-3.5-2.4.9-2-.9L14 3Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    pencil: (
      <>
        <path d="m4 16-1 5 5-1L20 8l-4-4Z" />
        <path d="m13 7 4 4" />
      </>
    ),
    external: (
      <>
        <path d="M14 3h7v7M21 3 10 14" />
        <path d="M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" />
      </>
    ),
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="7" r="4" />
        <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" />
      </>
    ),
    warning: (
      <>
        <path d="M12 3 2 21h20Z" />
        <path d="M12 9v5M12 17v.1" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 6v6l4 2" />
      </>
    ),
    book: (
      <>
        <path d="M12 5v16M12 5C9 2 5 2 2 3v16c4-1 7 0 10 2 3-2 6-3 10-2V3c-3-1-7-1-10 2Z" />
      </>
    )
  };

  return (
    <svg
      className="ll-app-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {icons[name]}
    </svg>
  );
}
