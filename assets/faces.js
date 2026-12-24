// Drawn faces for the EQ test. Each expression follows the facial movements that
// research links to it, such as raised inner eyebrows for sadness.
const Faces = (() => {
  const INK = '#14262b';
  const line = (d, w = 6) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // An open eye: outline, iris, pupil and upper lid line. h is how far it is open, lidIn and lidOut tilt the lid.
  const eye = (cx, side, h, tilt = 0, low = 1) => {
    const cy = 92, w = 17, inX = cx + side * w, outX = cx - side * w, id = `e${cx}${Math.round(h * 10)}${tilt}${low}`;
    const shape = `M${outX} ${cy + tilt}Q${cx} ${cy - h * 2 + 2} ${inX} ${cy - tilt}Q${cx} ${cy + h * 1.6 * low} ${outX} ${cy + tilt}Z`;
    return `<clipPath id="${id}"><path d="${shape}"/></clipPath><path d="${shape}" fill="#fff"/><g clip-path="url(#${id})"><circle cx="${cx}" cy="${cy}" r="9.5" fill="#3c7580"/><circle cx="${cx}" cy="${cy}" r="5" fill="${INK}"/></g><path d="${shape}" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
  };
  const eyes = (h, tilt, low) => eye(70, 1, h, tilt, low) + eye(130, -1, h, tilt, low);
  const nose = line('M100 98C98 108 94 116 95 120C97 124 104 124 107 121', 4);
  const teeth = (d) => `<path d="${d}" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
  const mouth = (d) => `<path d="${d}" fill="#7d2b23" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
  const LOOKS = {
    // cheeks raised, eyes curved, corners up
    joy: () => line('M50 66Q68 54 88 64M112 64Q132 54 150 66') + line('M54 95Q70 80 86 95M114 95Q130 80 146 95') + line('M44 88L37 84M45 96L37 97M156 88L163 84M155 96L163 97', 3.5)
      + nose + teeth('M64 134Q100 142 136 134Q128 168 100 168Q72 168 64 134Z') + line('M56 128Q58 136 62 140M144 128Q142 136 138 140', 4),
    // only the mouth moves
    polite: () => line('M50 68Q68 60 88 67M112 67Q132 60 150 68') + eyes(10, 0) + nose + line('M70 142Q100 158 130 142'),
    // inner brows up, lids droop, corners down
    sad: () => line('M48 76Q66 68 86 56M114 56Q134 68 152 76') + eyes(7, 4) + nose + line('M74 156Q100 138 126 156') + line('M88 166Q100 162 112 166', 3.5),
    // brows down and together, eyes narrow, lips pressed
    anger: () => line('M48 62Q68 68 90 82M110 82Q132 68 152 62', 8) + eyes(7, -3, 0.8) + line('M96 72V62M104 72V62', 3.5) + nose + line('M72 148H128', 7) + line('M84 160Q100 156 116 160', 3.5),
    // brows high and curved, eyes wide, jaw dropped
    surprise: () => line('M48 56Q68 36 88 52M112 52Q132 36 152 56') + eyes(15, 0) + nose + mouth('M100 134C114 134 119 146 119 156C119 168 111 176 100 176C89 176 81 168 81 156C81 146 86 134 100 134Z'),
    // brows raised and drawn together, eyes wide, mouth stretched sideways
    fear: () => line('M46 66Q64 56 90 52M110 52Q136 56 154 66') + line('M96 58V46M104 58V46', 3.5) + eyes(15, 2) + nose + teeth('M62 148Q100 136 138 148Q140 162 132 164Q100 158 68 164Q60 162 62 148Z') + line('M82 143V160M100 141V159M118 143V160', 3),
    // nose wrinkled, upper lip raised
    disgust: () => line('M48 70Q68 70 90 78M110 78Q132 70 152 70', 7) + eyes(6, -1, 0.7) + line('M88 100Q100 92 112 100M90 109Q100 102 110 109', 3.5) + line('M92 122Q100 116 108 122', 4) + line('M84 116Q74 126 68 140M116 116Q126 126 132 140', 4)
      + mouth('M74 152Q86 134 100 142Q114 134 126 152Q100 150 74 152Z') + line('M84 164Q100 160 116 164', 4),
    // one mouth corner tight and raised
    contempt: () => line('M50 68Q68 61 88 68M112 66Q132 54 150 62') + eyes(8, 0, 0.8) + nose + line('M74 150Q104 152 128 136') + line('M134 126Q140 134 135 144', 4.5),
  };
  const draw = (look) => `<svg class="face" viewBox="0 0 200 200" role="img" aria-label="A drawn face to judge"><rect width="200" height="200" rx="26" fill="#86b8b5"/><path d="M100 14C146 14 170 48 168 98C166 150 138 188 100 188C62 188 34 150 32 98C30 48 54 14 100 14Z" fill="#f7dfa6"/><path d="M30 92C22 34 60 6 100 6C140 6 178 34 170 92C160 62 146 44 128 34C104 46 66 44 48 46C40 58 34 72 30 92Z" fill="#183a42"/>${LOOKS[look]()}</svg>`;
  return { draw, LOOKS };
})();
