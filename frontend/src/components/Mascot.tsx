import styles from './Mascot.module.css';

interface MascotProps {
  size?: number;
  mood?: 'happy' | 'cheer';
  variant?: 'box' | 'lid' | 'turtle';
  expressive?: boolean;
}

/** Maskot bileşeni: ana sayfada kitap tutan "Bilge Kaplumbağa", öğrenci akışında kutu varyantları. */
export function Mascot({
  size = 120,
  mood = 'happy',
  variant = 'box',
  expressive = false,
}: MascotProps) {
  if (variant === 'turtle') {
    return (
      <svg
        className={styles.mascot}
        width={size}
        height={size}
        viewBox="0 0 140 140"
        aria-hidden="true"
        focusable="false"
      >
        {/* Yumuşak zemin gölgesi */}
        <ellipse cx="70" cy="126" rx="38" ry="6" className={styles.turtleShadow} />

        {/* Küçük kuyruk ve arka ayaklar */}
        <path d="M98 92 q14 -2 12 6 q-5 4 -12 0 z" className={styles.turtleSkin} />
        <rect x="44" y="102" width="16" height="20" rx="8" className={styles.turtleSkin} />
        <rect x="80" y="102" width="16" height="20" rx="8" className={styles.turtleSkin} />

        {/* Kaplumbağa kabuğu */}
        <ellipse cx="70" cy="76" rx="44" ry="34" className={styles.turtleShell} />
        <path
          d="M52 50 q18 -10 36 0 l8 20 q-26 12 -52 0 z"
          className={styles.turtleShellPanel}
        />
        <path
          d="M36 74 q34 14 68 0"
          className={styles.turtleShellLine}
        />
        <ellipse cx="70" cy="76" rx="44" ry="34" className={styles.turtleOutline} />

        {/* Alt karın / kabuk kenarı */}
        <rect x="34" y="88" width="72" height="16" rx="8" className={styles.turtleBelly} />

        {/* Sevimli baş */}
        <g className={expressive ? styles.nod : undefined}>
          <circle cx="70" cy="40" r="24" className={styles.turtleSkin} />
          <ellipse cx="55" cy="45" rx="5" ry="3" className={styles.turtleCheek} />
          <ellipse cx="85" cy="45" rx="5" ry="3" className={styles.turtleCheek} />

          {mood === 'cheer' ? (
            <>
              <path d="M56 36 q5 -6 10 0" className={styles.turtleSmile} />
              <path d="M74 36 q5 -6 10 0" className={styles.turtleSmile} />
            </>
          ) : (
            <g className={expressive ? styles.blink : undefined}>
              <circle cx="60" cy="36" r="4.5" className={styles.eye} />
              <circle cx="80" cy="36" r="4.5" className={styles.eye} />
              <circle cx="61.6" cy="34.4" r="1.5" fill="#ffffff" />
              <circle cx="81.6" cy="34.4" r="1.5" fill="#ffffff" />
            </g>
          )}
          <path d="M62 46 q8 7 16 0" className={styles.turtleSmile} />
        </g>

        {/* Açık kitap (göğüs önünde) */}
        <g>
          {/* Sol kapak */}
          <path
            d="M40 72 L70 78 L70 108 L40 102 Z"
            className={styles.bookCover}
          />
          {/* Sağ kapak */}
          <path
            d="M100 72 L70 78 L70 108 L100 102 Z"
            className={styles.bookCover}
          />
          {/* Sol sayfa */}
          <path
            d="M44 74 L70 79 L70 104 L44 99 Z"
            className={styles.bookPage}
          />
          {/* Sağ sayfa */}
          <path
            d="M96 74 L70 79 L70 104 L96 99 Z"
            className={styles.bookPage}
          />
          {/* Yazı çizgileri */}
          <path d="M50 82 l14 2.5 M50 89 l14 2.5 M50 95 l10 2" className={styles.bookLine} />
          <path d="M76 84.5 l14 -2.5 M76 91.5 l14 -2.5 M76 97 l10 -2" className={styles.bookLine} />
          {/* Orta dikiş */}
          <line x1="70" y1="78" x2="70" y2="106" className={styles.turtleThinOutline} />
        </g>

        {/* Kitabı tutan minik ön patiler */}
        <ellipse cx="42" cy="88" rx="9" ry="7.5" transform="rotate(-18 42 88)" className={styles.turtleSkin} />
        <ellipse cx="98" cy="88" rx="9" ry="7.5" transform="rotate(18 98 88)" className={styles.turtleSkin} />
      </svg>
    );
  }

  if (variant === 'lid') {
    return (
      <svg
        className={styles.mascot}
        width={size}
        height={size}
        viewBox="0 0 120 120"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M18 68 q-12 -10 -8 -24" className={styles.line} />
        <path d="M102 68 q12 -10 8 -24" className={styles.line} />
        <rect x="20" y="24" width="80" height="76" rx="22" className={styles.lidBody} />
        <path
          d="M24 44 c0 -12 10 -20 22 -20 h28 c12 0 22 8 22 20 z"
          className={styles.lidTop}
        />
        <rect x="20" y="24" width="80" height="76" rx="22" className={styles.outline} />
        <circle cx="44" cy="60" r="6.5" className={styles.eye} />
        <circle cx="76" cy="60" r="6.5" className={styles.eye} />
        <circle cx="46" cy="58" r="2" fill="#ffffff" />
        <circle cx="78" cy="58" r="2" fill="#ffffff" />
        <path d="M48 76 q12 10 24 0" className={styles.lidSmile} />
      </svg>
    );
  }
  return (
    <svg
      className={styles.mascot}
      width={size}
      height={size * 1.03}
      viewBox="0 0 120 124"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M18 72 q-14 -4 -12 -18" className={styles.line} />
      <path d="M102 60 q16 -10 10 -26" className={styles.line} />
      <rect x="18" y="22" width="84" height="84" rx="24" className={styles.body} />
      <path
        d="M18 60 h84 v22 a24 24 0 0 1 -24 24 h-36 a24 24 0 0 1 -24 -24 z"
        className={styles.fill}
      />
      <rect x="18" y="22" width="84" height="84" rx="24" className={styles.outline} />
      {mood === 'cheer' ? (
        <>
          <path d="M38 50 q8 -8 16 0" className={styles.line} />
          <path d="M66 50 q8 -8 16 0" className={styles.line} />
        </>
      ) : (
        <>
          <circle cx="46" cy="48" r="7" className={styles.eye} />
          <circle cx="74" cy="48" r="7" className={styles.eye} />
        </>
      )}
      <path d="M50 70 q10 9 20 0" className={styles.smile} />
    </svg>
  );
}
