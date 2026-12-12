(() => {
  // 底色和装饰固定，角色在 60 × 60 的画布中央随音乐摇摆。
  function cover(color, background, art) {
    return `<svg viewBox="0 0 60 60" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <g stroke="none" stroke-linecap="round" stroke-linejoin="round">
        <rect width="60" height="60" rx="18" fill="${color}"/>
        ${background}
        <g class="cover-art">${art}</g>
      </g>
    </svg>`;
  }

  const smile = `
    <g fill="#31213d">
      <ellipse cx="25" cy="28" rx="1.9" ry="3.1"/>
      <ellipse cx="35" cy="28" rx="1.9" ry="3.1"/>
    </g>
    <path d="M27 33q3 4 6 0" fill="none" stroke="#31213d" stroke-width="1.9"/>`;

  const petals = Array.from(
    { length: 10 },
    (_, i) => `<ellipse cx="30" cy="13.5" rx="6.1" ry="8.5" transform="rotate(${i * 36} 30 29)"/>`,
  ).join("");

  const covers = {
    star: cover(
      "#413780",
      `<circle cx="12" cy="14" r="1.6" fill="#fff"/>
       <circle cx="47" cy="48" r="1.5" fill="#c8b8ff"/>
       <path d="m46 5 1.6 5L52 12l-4.4 1.6L46 19l-1.7-5.4L40 12l4.3-2Z M10 39l1.4 3.4 3.6 1.3-3.6 1.4L10 49l-1.4-3.9L5 43.7l3.6-1.3Z" fill="#fff7c5"/>`,
      `<path d="M26 14Q30 5 34 14L38 22L47 23Q56 24 49 31L42 37L44 46Q46 55 37 50L30 46L22 50Q13 54 16 45L18 36L11 30Q4 23 13 22L22 21Z" fill="#ffbf23"/>
       <path d="M26 12Q30 4 34 12L38 20L47 21Q56 22 49 29L42 35L44 44Q46 53 37 48L30 44L22 48Q13 52 16 43L18 34L11 28Q4 21 13 20L22 19Z" fill="#ffe356"/>
       ${smile}`,
    ),

    tiger: cover(
      "#169c8e",
      `<path fill="#53d6a0" d="M4 43q10-5 18 9Q10 54 4 43M39 9Q47 2 53 6Q48 13 39 9"/>
       <circle cx="49" cy="49" r="2" fill="#b0f994"/>`,
      `<g fill="#ffac32" stroke="#573131" stroke-width="3.5">
         <circle cx="17" cy="19" r="7.8"/><circle cx="43" cy="19" r="7.8"/>
       </g>
       <path d="M11 33Q12 15 30 15T49 33Q52 51 30 51T11 33" fill="#eb6527"/>
       <path d="M9 33Q10 13 30 13T51 33Q53 49 30 49T9 33" fill="#ffb339"/>
       <path fill="#573131" d="M26 13.3Q30 24 34 13.3Q30 12.7 26 13.3M10 27Q23 32 9 32ZM9 35Q22 36 11 41ZM50 27Q37 32 51 32ZM51 35Q38 36 49 41Z"/>
       <g fill="#31213d">
         <ellipse cx="22" cy="29" rx="2.2" ry="3.2"/><ellipse cx="38" cy="29" rx="2.2" ry="3.2"/>
       </g>
       <path fill="#fff3cd" d="M30 34C15 27 14 48 30 44C46 48 45 27 30 34"/>
       <path d="M27 34h6q0 3-3 3t-3-3M30 37q-1 5-5 2m5-2q1 5 5 2" stroke="#432635" fill="#432635" stroke-width="1.8"/>`,
    ),

    joy: cover(
      "#4789ec",
      `<g fill="#beeaff"><circle cx="11" cy="11" r="1.8"/><circle cx="50" cy="45" r="1.5"/></g>`,
      `<g fill="#ff9232" transform="translate(0 2)">${petals}</g>
       <g fill="#ffcf32">${petals}</g>
       <circle cx="30" cy="30" r="14.5" fill="#f68f20"/>
       <circle cx="30" cy="29" r="14" fill="#fff09b"/>
       <g fill="#ff9378">
         <ellipse cx="21.8" cy="32" rx="2.8" ry="2"/><ellipse cx="38.2" cy="32" rx="2.8" ry="2"/>
       </g>
       ${smile}`,
    ),

    bells: cover(
      "#146152",
      `<path fill="#e0faff" d="m11 20 1.5 4 4 1.5-4 1.5L11 31l-1.5-4-4-1.5L9.5 24Z M48 16l1.4 3.6L53 21l-3.6 1.4L48 26l-1.4-3.6L43 21l3.6-1.4Z"/>
       <circle cx="44" cy="51" r="1.8" fill="#a1e0c5"/>`,
      `<circle cx="30" cy="46" r="6" fill="#ffa528"/>
       <path d="M11 43Q16 37 16 30C16 11 44 11 44 30Q44 37 49 43Z" fill="#ffbd1e"/>
       <path d="M13 43Q17 36 17 30C18 15 38 16 38 30Q38 38 42 43Z" fill="#ffe34b"/>
       <path d="M21 32q0-5 4-7" stroke="#fff7b7" fill="none" stroke-width="3.3"/>
       <rect x="9" y="41" width="42" height="7" rx="3.5" fill="#f5961e"/>
       <rect x="9" y="39" width="42" height="6.5" rx="3.25" fill="#ffda46"/>
       <path d="M30 15C9-7 11 32 30 18C49 32 51-7 30 15" fill="#ff455d"/>
       <path d="M21 15l7 2m4 0 7-2" stroke="#b42449" stroke-width="3"/>
       <circle cx="30" cy="16" r="5.5" fill="#ff6972"/>`,
    ),

    lamb: cover(
      "#fa8398",
      `<circle cx="12" cy="12" r="2" fill="#ffdecf"/>
       <path d="M46 10q2 3 5 4-3 1-5 4-1-3-5-4 4-1 5-4" fill="#fff3c2"/>`,
      `<path fill="#f2dac4" d="M11 32C5 22 14 15 20 17C22 7 38 7 40 17C49 15 54 26 49 32C54 38 48 47 42 47C40 56 20 56 18 47C10 47 7 37 11 32"/>
       <path fill="#fffaf0" d="M11 30C5 20 14 13 20 15C22 5 38 5 40 15C49 13 54 24 49 30C54 36 48 45 42 45C40 54 20 54 18 45C10 45 7 35 11 30"/>
       <path d="M22 23C4 18 1 46 18 33M38 23C56 18 59 46 42 33" fill="#6b4050"/>
       <ellipse cx="30" cy="31" rx="14.5" ry="14" fill="#8d5c57"/>
       <path fill="#fffaf0" d="M15 18Q19 5 32 11Q47 11 45 22Q41 28 36 23Q30 30 24 23Q17 28 15 18"/>
       <g fill="#241828"><ellipse cx="24" cy="31" rx="1.9" ry="2.9"/><ellipse cx="36" cy="31" rx="1.9" ry="2.9"/></g>
       <path d="M27 36h6q-3 5-6 0M30 38q-1 4-4 2m4-2q1 4 4 2" fill="#ffd0b5" stroke="#ffd0b5" stroke-width="1.7"/>`,
    ),

    birthday: cover(
      "#9562db",
      `<path d="M10 17l3 3m31-7 3-3" stroke="#ffdd52" stroke-width="3"/>
       <path d="M17 10l-1-3m34 17 3-2" stroke="#7bffe8" stroke-width="3"/>`,
      `<rect x="11" y="24" width="38" height="26" rx="5" fill="#f99042"/>
       <rect x="11" y="28" width="38" height="18" rx="3" fill="#ffcd74"/>
       <path d="M10 29Q10 24 16 24H44Q50 24 50 29Q50 39 42 34Q36 29 33 34Q30 39 26 34Q23 29 17 34Q10 39 10 29" fill="#ed5484"/>
       <path d="M10 26Q10 21 16 21H44Q50 21 50 26Q50 36 42 31Q36 26 33 31Q30 36 26 31Q23 26 17 31Q10 36 10 26" fill="#fff6ea"/>
       <g fill="#ff4963"><circle cx="18" cy="20" r="4.2"/><circle cx="42" cy="20" r="4.2"/></g>
       <rect x="27" y="13" width="6" height="11" rx="1.5" fill="#50d8e3"/>
       <path d="M28 20l4-3" stroke="#e4fffa" stroke-width="2"/>
       <path d="M30 6C16 18 44 18 30 6" fill="#ffe444"/>
       <g transform="translate(0 15) scale(1 .85)">${smile}</g>
       <rect x="7" y="48" width="46" height="4" rx="2" fill="#ffb4cc"/>`,
    ),
  };
  window.recitalCover = (id) => (Object.hasOwn(covers, id) ? covers[id] : covers.star);
})();
