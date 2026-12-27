// Fotoğraf yokken gösterilen özgün portre çizimi. Parametrik olduğu için her
// hayvan için ayrı dosya gerekmez ve lisans sorunu yoktur.

import type { Animal, AnimalArt as Art, Species } from '@bakim-defteri/domain/types';

const INK = '#2A2521';

// Önceki sürümlerin arka planları; tarayıcıda kayıtlı eski veriler de güncel
// paletle görünsün diye çizim sırasında eşlenir.
const LEGACY_BG: Record<string, string> = {
  '#DCE4D3': '#DCE9F5',
  '#EBDACA': '#E7DFF2',
  '#ECE5D5': '#F9E7B5',
  '#D3DCC6': '#EAC5C5',
  '#DCE4DD': '#DCE9F5',
  '#DFE4E9': '#E7DFF2',
  '#E6E8EA': '#F9E7B5',
  '#D5DEDA': '#EAC5C5',
};

function isDark(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b < 90;
}

function Dog({ art }: { art: Art }) {
  const { coat, accent, muzzle, ears, marking } = art;
  const dark = isDark(coat);
  return (
    <g>
      {/* omuzlar */}
      <ellipse cx="120" cy="196" rx="74" ry="52" fill={coat} />
      <path d="M96 150 Q120 168 144 150 L150 180 L90 180 Z" fill={accent} opacity="0.35" />
      {/* dik kulaklar başın arkasında */}
      {ears !== 'yatik' && (
        <g>
          <path d="M80 76 L70 24 L112 54 Z" fill={accent} />
          <path d="M160 76 L170 24 L128 54 Z" fill={accent} />
          <path d="M84 68 L77 36 L104 56 Z" fill={muzzle} opacity="0.55" />
          <path d="M156 68 L163 36 L136 56 Z" fill={muzzle} opacity="0.55" />
          {ears === 'yari' && (
            <g>
              <path d="M70 24 L90 39 L74 47 Z" fill={accent} />
              <path d="M170 24 L150 39 L166 47 Z" fill={accent} />
              <path d="M70 24 L90 39 L74 47 Z" fill={INK} opacity="0.12" />
              <path d="M170 24 L150 39 L166 47 Z" fill={INK} opacity="0.12" />
            </g>
          )}
        </g>
      )}
      {/* baş */}
      <ellipse cx="120" cy="94" rx="47" ry="45" fill={coat} />
      {marking === 'alin' && <path d="M113 52 Q120 48 127 52 L131 104 L109 104 Z" fill={muzzle} />}
      {marking === 'goz' && <ellipse cx="102" cy="86" rx="15" ry="13" fill={accent} />}
      {/* yatık kulaklar başın önünde */}
      {ears === 'yatik' && (
        <g>
          <path d="M84 60 C60 58 50 96 60 126 C67 134 82 124 88 98 Z" fill={accent} />
          <path d="M156 60 C180 58 190 96 180 126 C173 134 158 124 152 98 Z" fill={accent} />
        </g>
      )}
      {/* ağız bölgesi */}
      <ellipse cx="120" cy="115" rx="23" ry="18" fill={muzzle} />
      {/* gözler */}
      {dark && (
        <g fill={muzzle} opacity="0.5">
          <circle cx="102" cy="86" r="7" />
          <circle cx="138" cy="86" r="7" />
        </g>
      )}
      <circle cx="102" cy="86" r="4.6" fill={INK} />
      <circle cx="138" cy="86" r="4.6" fill={INK} />
      <circle cx="103.6" cy="84.4" r="1.4" fill="#FFFDF8" />
      <circle cx="139.6" cy="84.4" r="1.4" fill="#FFFDF8" />
      {/* burun ve ağız */}
      <path d="M110 105 Q120 100 130 105 Q128 113 120 115 Q112 113 110 105 Z" fill={INK} />
      <path
        d="M120 115 L120 121 M120 121 Q113 128 107 122 M120 121 Q127 128 133 122"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

function Cat({ art }: { art: Art }) {
  const { coat, accent, muzzle, marking } = art;
  const dark = isDark(coat);
  return (
    <g>
      <ellipse cx="120" cy="198" rx="66" ry="50" fill={coat} />
      <path d="M82 74 L84 28 L114 56 Z" fill={coat} />
      <path d="M158 74 L156 28 L126 56 Z" fill={coat} />
      <path d="M87 64 L88 40 L106 56 Z" fill="#D9A79A" opacity="0.7" />
      <path d="M153 64 L152 40 L134 56 Z" fill="#D9A79A" opacity="0.7" />
      <ellipse cx="120" cy="98" rx="50" ry="42" fill={coat} />
      {/* tekir çizgileri */}
      <g stroke={accent} strokeWidth="4" strokeLinecap="round" opacity="0.8">
        <path d="M110 60 L112 74" />
        <path d="M120 58 L120 74" />
        <path d="M130 60 L128 74" />
        <path d="M72 96 L84 98" />
        <path d="M74 106 L85 106" />
        <path d="M168 96 L156 98" />
        <path d="M166 106 L155 106" />
      </g>
      {marking === 'goz' && <ellipse cx="102" cy="92" rx="15" ry="12" fill={accent} />}
      <ellipse cx="111" cy="114" rx="12" ry="10" fill={muzzle} />
      <ellipse cx="129" cy="114" rx="12" ry="10" fill={muzzle} />
      {dark && (
        <g fill={muzzle} opacity="0.45">
          <ellipse cx="102" cy="92" rx="10" ry="8" />
          <ellipse cx="138" cy="92" rx="10" ry="8" />
        </g>
      )}
      <ellipse cx="102" cy="92" rx="7.5" ry="5.6" fill="#8C9A4E" />
      <ellipse cx="138" cy="92" rx="7.5" ry="5.6" fill="#8C9A4E" />
      <ellipse cx="102" cy="92" rx="1.8" ry="5" fill={INK} />
      <ellipse cx="138" cy="92" rx="1.8" ry="5" fill={INK} />
      <path d="M114 106 L126 106 L120 112 Z" fill="#B46F63" />
      <path
        d="M120 112 L120 117 M120 117 Q115 122 110 119 M120 117 Q125 122 130 119"
        stroke={INK}
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
      <g stroke={INK} strokeWidth="1.1" opacity="0.55" strokeLinecap="round">
        <path d="M100 115 L72 110" />
        <path d="M100 119 L72 122" />
        <path d="M140 115 L168 110" />
        <path d="M140 119 L168 122" />
      </g>
    </g>
  );
}

export function ArtSvg({ art, species, title }: { art: Art; species: Species; title?: string }) {
  return (
    <svg
      viewBox="0 0 240 180"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <rect width="240" height="180" fill={LEGACY_BG[art.bg] ?? art.bg} />
      {species === 'kedi' ? <Cat art={art} /> : <Dog art={art} />}
    </svg>
  );
}

/** Hayvanın fotoğrafı varsa onu, yoksa çizimini gösterir. */
export function AnimalPortrait({ animal, className }: { animal: Animal; className?: string }) {
  const label = `${animal.name} için ${animal.photo ? 'fotoğraf' : 'çizim'}`;
  return (
    <div className={`portrait ${className ?? ''}`}>
      {animal.photo ? (
        <img src={animal.photo} alt={label} />
      ) : (
        <ArtSvg art={animal.art} species={animal.species} title={label} />
      )}
    </div>
  );
}
