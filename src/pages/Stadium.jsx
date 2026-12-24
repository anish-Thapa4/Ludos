// Two banks of floodlights frame the copy. The pitch stays anchored to the bottom.
function Stand({ mirror = false }) {
  return (
    <g transform={mirror ? "translate(1000 0) scale(-1 1)" : undefined}>
      <path d="M0 315V208L254 293L500 302V325" fill="#252443" />
      <path
        d="M0 205L250 290L500 299"
        stroke="color-mix(in srgb,var(--accent) 82%,#272346)"
        fill="none"
        strokeWidth="4"
      />
      <path d="M0 224L244 299L500 308V328H0" fill="url(#crowd)" />
      <path
        d="M0 271L230 309L500 314"
        stroke="#8b83c2"
        fill="none"
        strokeWidth="3"
      />
      <path
        d="M96 234V82H107V239M92 236L110 92M112 238L92 92"
        stroke="#101022"
        fill="none"
        strokeWidth="5"
      />
      <g transform="translate(55 58) rotate(13 45 23)">
        <rect width="90" height="46" rx="6" fill="#272346" />
        {Array.from({ length: 21 }, (_, i) => (
          <circle
            key={i}
            cx={9 + (i % 7) * 12}
            cy={10 + Math.floor(i / 7) * 13}
            r="4.5"
            fill="#fffbea"
          />
        ))}
      </g>
      <path d="M49 95L144 114L510 345H92Z" fill="url(#beam)" />
      <circle cx="101" cy="82" r="102" fill="url(#glow)" />
    </g>
  );
}
/**
 * Decorative SVG stadium backdrop for the About hero with mirrored floodlight stands framing the pitch.
 */
export function Stadium() {
  return (
    <svg aria-hidden="true" viewBox="0 0 1000 390" className="stadium">
      <defs>
        <pattern
          id="crowd"
          width="23"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 2h5m8 6h4M7 11h3" stroke="#7973aa" strokeWidth="3" />
          <path d="M8 5h3m8-4h2" stroke="#f5e4bf" strokeWidth="2" />
        </pattern>
        <linearGradient id="beam" x2=".3" y2="1">
          <stop stopColor="#edeaff" stopOpacity=".48" />
          <stop offset="1" stopColor="#ded8ff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="glow">
          <stop stopColor="#fcf7ff" stopOpacity=".65" />
          <stop offset="1" stopColor="#dbcdff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Stand />
      <Stand mirror />
      <path d="M0 292Q500 345 1000 292V390H0Z" fill="#13152c" />
      <path
        d="M0 310Q500 352 1000 310V390H0Z"
        fill="color-mix(in srgb,var(--accent) 48%,#272346)"
      />
      <path
        d="M0 348Q500 318 1000 348V390H0Z"
        fill="color-mix(in srgb,var(--accent) 62%,#272346)"
      />
      <path
        d="M0 378Q500 343 1000 378V390H0Z"
        fill="color-mix(in srgb,var(--accent) 77%,#272346)"
      />
      <g fill="none" stroke="#f3eeff" strokeWidth="3" opacity=".75">
        <ellipse cx="500" cy="371" rx="156" ry="22" />
        <path d="M500 331V390M0 310Q500 352 1000 310" />
      </g>
    </svg>
  );
}
