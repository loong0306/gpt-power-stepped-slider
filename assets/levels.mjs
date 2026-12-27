// The row-major order matches the six cells in dragons.png.
export const levels = [
  ["low",    "龙崽", "#a2deff", "#226c91", 164],
  ["medium", "龙王", "#69c8ff", "#086bad", 173],
  ["high",   "龙宗", "#b5a5ff", "#6447bd", 182],
  ["xhigh",  "龙尊", "#df9fff", "#9244b7", 193],
  ["max",    "龙圣", "#ffe592", "#8d5d01", 202],
  ["ultra",  "龙帝", "#ffbc55", "#a85400", 211]
].map(([key, name, color, ink, size]) => Object.freeze({key, name, color, ink, size}))
