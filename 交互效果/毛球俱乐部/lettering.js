// 标题用同一套圆头笔画，保留文字标签，保证离线和不同系统上的字形一致。
window.drawTitle = function drawTitle(heading, text) {
  const glyphs = {
    毛: [9.2, "M10 13Q37 11 51 6M9 28 54 23M5 43 59 37M27 12V50Q27 58 35 58H51Q59 58 59 49"],
    球: [
      7.6,
      "M5 11H20M12 12V49M6 30H18M4.5 51 20 46M27 17H59M41 5V53Q41 61 32 58M53 5 56 8M26 26 30 32M25 49 34 41M58 26 52 33M42 24Q48 44 60 50",
    ],
    合: [8.7, "M5 25Q19 19 32 5Q43 17 59 24M20 26H44M13 58V39H51V58M14 56H51"],
    唱: [7, "M5.5 50V13H18V47H6M29 27V6H55V27ZM30 16.5H54M26 59V36H58V59M27 46.5H57M27 57H57"],
    团: [7.8, "M7 59V7H57V59M8 56H56M17 22H48M39 16V43Q39 50 31 47M36 23Q31 36 18 41"],
    弹: [
      7,
      "M6 7H20L19 19H7L6 34H20L18 53Q18 61 9 58M32 5 35 10M55 5 51 11M29 17H57V38H29ZM31 27.5H56M43 18V60M26 48H60",
    ],
    跳: [
      7,
      "M6 8H22V24H6ZM16 25V51M7 35V53M17 36H22M5 55 23 49M36 6V35Q36 53 27 59M28 15 30 22M27 41 35 34M48 6V51Q48 59 53 58Q60 59 60 51M59 15 54 23M50 33 58 40",
    ],
    乐: [8.5, "M12 13Q33 11 51 6M12 13 9 30H57M34 20V51Q34 61 24 58M16 41 6 54M48 41 58 53"],
    园: [7.1, "M6 59V6H58V59M8 57H57M21 17H43M16 28H48M26 29Q27 42 17 47M38 28V41Q38 50 48 46"],
    泡: [
      7.3,
      "M7 8 14 13M5 25 13 30M6 56 14 43M32 5Q29 15 22 22M30 13H57V34Q57 42 50 41M29 24H42V36H25V49Q25 57 33 57H51Q59 57 59 50",
    ],
    派: [
      7.4,
      "M7 7 14 13M5 25 13 30M6 56 14 43M23 57Q29 45 27 13Q41 11 53 6M36 58V25L55 19M45 25Q48 47 60 57M58 32 51 39",
    ],
    对: [8, "M5 13H27Q24 42 5 56M7 24 28 50M34 20H60M50 5V51Q50 61 40 57M34 31 39 40"],
  };
  const ns = "http://www.w3.org/2000/svg";
  heading.setAttribute("aria-label", text);
  heading.replaceChildren(
    ...[...text].map((letter) => {
      const svg = document.createElementNS(ns, "svg");
      svg.setAttribute("viewBox", "0 0 64 64");
      svg.setAttribute("aria-hidden", "true");
      const path = document.createElementNS(ns, "path");
      const [size, d] = glyphs[letter];
      path.setAttribute("stroke-width", size);
      path.setAttribute("d", d);
      svg.append(path);
      return svg;
    }),
  );
};
