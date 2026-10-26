// Hand-drawn 16×16 mascots and 9×9 UI icons.
// Mascot rows are *fills only*: the engine adds the outline and block lighting.
import type { SpriteDef } from './engine'

export const MASCOTS: Record<string, SpriteDef> = {
  // Clawd-style critter for Claude Code
  claude: {
    pal: { O: '#d97757', k: '#2a130c' },
    outline: '#3f1a0e',
    bevel: 'O',
    rows: [
      '................',
      '................',
      '................',
      '...OOOOOOOOOO...',
      '...OOOOOOOOOO...',
      '...OOkOOOOkOO...',
      '...OOkOOOOkOO...',
      '.OOOOOOOOOOOOOO.',
      '.OOOOOOOOOOOOOO.',
      '...OOOOOOOOOO...',
      '...OOOOOOOOOO...',
      '...O.O....O.O...',
      '...O.O....O.O...',
      '................',
      '................',
      '................'
    ]
  },

  // A soft cloud with a ">_" face for Codex
  codex: {
    pal: { O: '#e9ecf2', k: '#16806a' },
    outline: '#2f3441',
    bevel: 'O',
    hi: 0.6,
    lo: 0.22,
    rows: [
      '................',
      '................',
      '................',
      '.....OOOO.......',
      '....OOOOOO.OOO..',
      '..OOOOOOOOOOOOO.',
      '.OOOOOOOOOOOOOO.',
      '.OOOOOOOOOOOOOO.',
      '.OOOkOOOOOOOOOO.',
      '.OOOOkOOOOOOOOO.',
      '.OOOkOOkkkkOOOO.',
      '.OOOOOOOOOOOOOO.',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................'
    ]
  },

  // Twin sparkles — a four-point star creature for Gemini
  gemini: {
    pal: { B: '#5b7bea', P: '#9a6ee6', L: '#d9c6ff', k: '#11163a' },
    outline: '#161b45',
    bevel: 'BP',
    rows: [
      '................',
      '.......BB....L..',
      '.......BB...LLL.',
      '.......BB....L..',
      '......BBBB......',
      '.....BBBBBB.....',
      '....BBBBBBPP....',
      '.BBBBBkBBkPPPPP.',
      '.BBBBBkBPkPPPPP.',
      '....BBBPPPPP....',
      '.....BPPPPP.....',
      '......PPPP......',
      '.......PP.......',
      '.......PP.......',
      '.......PP.......',
      '................'
    ]
  },

  // A slime cube for OpenCode
  opencode: {
    pal: { G: '#94d05a', g: '#5f9a30', k: '#1d360d' },
    outline: '#22400f',
    bevel: 'G',
    rows: [
      '................',
      '................',
      '..GGGGGGGGGGGG..',
      '..GGGGGGGGGGGG..',
      '..GGggggggggGG..',
      '..GGggggggggGG..',
      '..GGgkkggkkgGG..',
      '..GGgkkggkkgGG..',
      '..GGggggggggGG..',
      '..GGgggkkgggGG..',
      '..GGggggggggGG..',
      '..GGggggggggGG..',
      '..GGGGGGGGGGGG..',
      '..GGGGGGGGGGGG..',
      '................',
      '................'
    ]
  },

  // A kettlebell for Kilo
  kilo: {
    pal: { Y: '#e9d24c', k: '#3a3008' },
    outline: '#463c0c',
    bevel: 'Y',
    rows: [
      '................',
      '....YYYYYYYY....',
      '...YY......YY...',
      '...YY......YY...',
      '...YY......YY...',
      '..YYYYYYYYYYYY..',
      '.YYYYYYYYYYYYYY.',
      '.YYYkYYYYYYkYYY.',
      '.YYYkYYYYYYkYYY.',
      '.YYYYYYYYYYYYYY.',
      '.YYYYYYkkYYYYYY.',
      '.YYYYYYYYYYYYYY.',
      '..YYYYYYYYYYYY..',
      '...YYYYYYYYYY...',
      '....YYYYYYYY....',
      '................'
    ]
  },

  // A buffalo for FreeBuff
  freebuff: {
    pal: { U: '#bf84d6', D: '#8a55a3', W: '#efe6d6', N: '#dcb6ea', k: '#26102f' },
    outline: '#2e1338',
    bevel: 'UW',
    rows: [
      '................',
      '................',
      '.WW..........WW.',
      '.WW..........WW.',
      '.WWW........WWW.',
      '..WWWDDDDDDWWW..',
      '...WUUDDDDUUW...',
      '...UUUUUUUUUU...',
      '...UUkUUUUkUU...',
      '...UUUUUUUUUU...',
      '....UNNNNNNU....',
      '....NNNNNNNN....',
      '....NkNNNNkN....',
      '.....NNNNNN.....',
      '................',
      '................'
    ]
  },

  // A robot head for Factory Droid
  droid: {
    pal: { M: '#8fb2c2', V: '#0f2b33', C: '#6fe6f5', g: '#55788a' },
    outline: '#1a313a',
    bevel: 'M',
    rows: [
      '................',
      '.......CC.......',
      '.......MM.......',
      '.......MM.......',
      '..MMMMMMMMMMMM..',
      '.MMMMMMMMMMMMMM.',
      '.MMVVVVVVVVVVMM.',
      '.MMVCCVVVVCCVMM.',
      '.MMVVVVVVVVVVMM.',
      '.MMMMMMMMMMMMMM.',
      '.MMMgMgMMgMgMMM.',
      '.MMMMMMMMMMMMMM.',
      '..MMMMMMMMMMMM..',
      '................',
      '................',
      '................'
    ]
  },

  // A tiny black hole crossed by a bright slash for Grok
  grok: {
    pal: { D: '#232331', R: '#ececf6' },
    outline: '#050508',
    bevel: 'D',
    hi: 0.28,
    lo: 0.35,
    rows: [
      '................',
      '..............R.',
      '.....DDDDDD..RR.',
      '...DDDDDDDDDRR..',
      '..DDDDDDDDDRRD..',
      '..DDDDDDDDRRDD..',
      '..DDDDDDDRRDDD..',
      '..DDDDDDRRDDDD..',
      '..DDDDDRRDDDDD..',
      '..DDDDRRDDDDDD..',
      '..DDDRRDDDDDDD..',
      '..DDRRDDDDDDDD..',
      '...RRDDDDDDDD...',
      '..RR.DDDDDD.....',
      '.RR.............',
      '................'
    ]
  },

  // An amethyst cluster for Qwen
  qwen: {
    pal: { A: '#9b7cf0', C: '#7a5fd8', B: '#b9a2f8', k: '#1d1240' },
    outline: '#241552',
    bevel: 'ACB',
    rows: [
      '................',
      '.......AA.......',
      '......AAAA......',
      '.....AAAAAA.....',
      '.....AAAAAA.BB..',
      '..CC.AkAAkA.BB..',
      '.CCCCAkAAkABBBB.',
      '.CCCCAAAAAABBBB.',
      '.CCCCAAAAAABBBB.',
      '.CCCCAAAAAABBBB.',
      '.CCCCAAAAAABBBB.',
      '..CCCAAAAAABBB..',
      '...CCAAAAAABB...',
      '....CAAAAAAB....',
      '................',
      '................'
    ]
  },

  // A goggled pilot for GitHub Copilot
  copilot: {
    pal: { H: '#e57fae', F: '#2a1f2e', L: '#e6f6ff', k: '#1b1622' },
    outline: '#3a1529',
    bevel: 'H',
    rows: [
      '................',
      '................',
      '................',
      '....HHHHHHHH....',
      '...HHHHHHHHHH...',
      '..HHHHHHHHHHHH..',
      '.FFFFFFFFFFFFFF.',
      '.FLLLLFFFFLLLLF.',
      '.FLkkLFFFFLkkLF.',
      '.FFFFFFHHFFFFFF.',
      '..HHHHHHHHHHHH..',
      '..HHHHkHHkHHHH..',
      '...HHHHkkHHHH...',
      '....HHHHHHHH....',
      '................',
      '................'
    ]
  },

  // A command block for plain PowerShell
  shell: {
    pal: { Q: '#c4864a', q: '#1f1e26', Y: '#f2c27a' },
    outline: '#33200e',
    bevel: 'Q',
    rows: [
      '................',
      '.QQQQQQQQQQQQQQ.',
      '.QQQQQQQQQQQQQQ.',
      '.QQqqqqqqqqqqQQ.',
      '.QQqqqqqqqqqqQQ.',
      '.QQqqqqqqqqqqQQ.',
      '.QQqYqqqqqqqqQQ.',
      '.QQqqYqqqqqqqQQ.',
      '.QQqqqYqqqqqqQQ.',
      '.QQqqYqqqqqqqQQ.',
      '.QQqYqqqYYYYqQQ.',
      '.QQqqqqqqqqqqQQ.',
      '.QQqqqqqqqqqqQQ.',
      '.QQQQQQQQQQQQQQ.',
      '.QQQQQQQQQQQQQQ.',
      '................'
    ]
  },

  // A spawn egg for any custom command (colours are hashed from the command)
  egg: {
    pal: { E: '#7aa36a', S: '#2f4a2a' },
    outline: '#1a1a1a',
    bevel: 'E',
    rows: [
      '................',
      '......EEEE......',
      '.....EEEEEE.....',
      '....EEEESEEE....',
      '....EEEEEEEE....',
      '...ESEEEEEEEE...',
      '...EEEEEESSEE...',
      '...EEEEEESSEE...',
      '...EESEEEEEEE...',
      '...ESSEEEEEEE...',
      '...EEEEEEESEE...',
      '...EEEEEEEEEE...',
      '....EEESEEEE....',
      '.....EEEEEE.....',
      '......EEEE......',
      '................'
    ]
  }
}

// The dzzspace </> mark, echoing the app icon's orange → blue glow
export const BRAND: SpriteDef = {
  pal: { O: '#e88a3c', B: '#3a9de8', t: '#cfeeff', s: '#ffe0c2' },
  outline: '#0b0b10',
  bevel: 'OB',
  rows: [
    '....................',
    '..........tt........',
    '..........tt........',
    '.....OO...tt.BB.....',
    '....OO....tt..BB....',
    '...OO....tt....BB...',
    '..OO.....tt.....BB..',
    '.OO......tt......BB.',
    '.OO......ss......BB.',
    '..OO.....ss.....BB..',
    '...OO...ss.....BB...',
    '....OO..ss....BB....',
    '.....OO.ss...BB.....',
    '........ss..........',
    '........ss..........',
    '....................'
  ]
}

// 9×9 mono icons, tinted with currentColor
export const ICONS: Record<string, string[]> = {
  plus: [
    '.........',
    '....#....',
    '....#....',
    '....#....',
    '.#######.',
    '....#....',
    '....#....',
    '....#....',
    '.........'
  ],
  close: [
    '.........',
    '.##...##.',
    '..##.##..',
    '...###...',
    '....#....',
    '...###...',
    '..##.##..',
    '.##...##.',
    '.........'
  ],
  refresh: [
    '.........',
    '..####.#.',
    '.#....##.',
    '.#...###.',
    '.#.......',
    '.#.....#.',
    '..#...#..',
    '...###...',
    '.........'
  ],
  trash: [
    '...###...',
    '.#######.',
    '.........',
    '..#####..',
    '..#.#.#..',
    '..#.#.#..',
    '..#.#.#..',
    '..#####..',
    '.........'
  ],
  pencil: [
    '.........',
    '......##.',
    '.....#.##',
    '....#.##.',
    '...#.##..',
    '..#.##...',
    '.###.....',
    '.##......',
    '.........'
  ],
  gear: [
    '....#....',
    '.#.###.#.',
    '..#####..',
    '.##...##.',
    '###...###',
    '.##...##.',
    '..#####..',
    '.#.###.#.',
    '....#....'
  ],
  folder: [
    '.........',
    '###......',
    '#..#####.',
    '#.......#',
    '#.......#',
    '#.......#',
    '#.......#',
    '#########',
    '.........'
  ],
  home: [
    '....#....',
    '...###...',
    '..##.##..',
    '.##...##.',
    '##.....##',
    '.#.....#.',
    '.#.###.#.',
    '.#.#.#.#.',
    '.###.###.'
  ],
  sidebar: [
    '#########',
    '#.#.....#',
    '###.....#',
    '#.#.....#',
    '###.....#',
    '#.#.....#',
    '###.....#',
    '#.#.....#',
    '#########'
  ],
  play: [
    '..#......',
    '..##.....',
    '..###....',
    '..####...',
    '..#####..',
    '..####...',
    '..###....',
    '..##.....',
    '..#......'
  ],
  check: [
    '.........',
    '........#',
    '.......##',
    '......##.',
    '#....##..',
    '##..##...',
    '.####....',
    '..##.....',
    '.........'
  ],
  chevronRight: [
    '.........',
    '...#.....',
    '...##....',
    '....##...',
    '.....##..',
    '....##...',
    '...##....',
    '...#.....',
    '.........'
  ],
  chevronLeft: [
    '.........',
    '.....#...',
    '....##...',
    '...##....',
    '..##.....',
    '...##....',
    '....##...',
    '.....#...',
    '.........'
  ],
  winMin: [
    '...........',
    '...........',
    '...........',
    '...........',
    '...........',
    '###########',
    '...........',
    '...........',
    '...........',
    '...........',
    '...........'
  ],
  winMax: [
    '###########',
    '#.........#',
    '#.........#',
    '#.........#',
    '#.........#',
    '#.........#',
    '#.........#',
    '#.........#',
    '#.........#',
    '#.........#',
    '###########'
  ],
  winRestore: [
    '..#########',
    '..#.......#',
    '#########.#',
    '#.......#.#',
    '#.......#.#',
    '#.......#.#',
    '#.......#.#',
    '#.......#.#',
    '#.......###',
    '#.......#..',
    '#########..'
  ],
  winClose: [
    '#.........#',
    '.#.......#.',
    '..#.....#..',
    '...#...#...',
    '....#.#....',
    '.....#.....',
    '....#.#....',
    '...#...#...',
    '..#.....#..',
    '.#.......#.',
    '#.........#'
  ],
  terminal: [
    '#########',
    '#.......#',
    '#.#.....#',
    '#..#....#',
    '#.#..##.#',
    '#.......#',
    '#.......#',
    '#########',
    '.........'
  ],
  keyboard: [
    '.........',
    '#########',
    '#.#.#.#.#',
    '#########',
    '#.#.#.#.#',
    '#########',
    '#..###..#',
    '#########',
    '.........'
  ],
  sound: [
    '.........',
    '...#..#..',
    '..##...#.',
    '####.#.#.',
    '####.#.#.',
    '####.#.#.',
    '..##...#.',
    '...#..#..',
    '.........'
  ],
  mute: [
    '.........',
    '...#.....',
    '..##.....',
    '####.#.#.',
    '####..#..',
    '####.#.#.',
    '..##.....',
    '...#.....',
    '.........'
  ],
  // ---- workspace emblems ----
  diamond: [
    '.........',
    '..#####..',
    '.#######.',
    '#########',
    '.##.#.##.',
    '..##.##..',
    '...###...',
    '....#....',
    '.........'
  ],
  star: [
    '....#....',
    '....#....',
    '...###...',
    '#########',
    '.#######.',
    '..#####..',
    '..##.##..',
    '.##...##.',
    '.#.....#.'
  ],
  flame: [
    '....#....',
    '...##....',
    '...###...',
    '..####.#.',
    '.#######.',
    '.###.###.',
    '.##...##.',
    '.##...##.',
    '..#####..'
  ],
  leaf: [
    '.....####',
    '...######',
    '..###..##',
    '.###..###',
    '.##..####',
    '.#..####.',
    '.######..',
    '#........',
    '.........'
  ],
  bolt: [
    '....###..',
    '...###...',
    '..###....',
    '.#######.',
    '....###..',
    '...###...',
    '..##.....',
    '.##......',
    '.#.......'
  ],
  crown: [
    '.........',
    '#...#...#',
    '##.###.##',
    '#########',
    '#########',
    '#########',
    '.........',
    '#########',
    '.........'
  ],
  moon: [
    '...####..',
    '..###....',
    '.###.....',
    '.###.....',
    '.###.....',
    '.####....',
    '..######.',
    '...####..',
    '.........'
  ],
  chest: [
    '.........',
    '#########',
    '#.......#',
    '#########',
    '#...#...#',
    '#..###..#',
    '#...#...#',
    '#########',
    '.........'
  ],
  flask: [
    '..#####..',
    '...#.#...',
    '...#.#...',
    '..#...#..',
    '.#.....#.',
    '#.#.#.#.#',
    '#########',
    '#########',
    '.#######.'
  ],
  rocket: [
    '....#....',
    '...###...',
    '..##.##..',
    '..#####..',
    '..#####..',
    '.#######.',
    '##.###.##',
    '#..#.#..#',
    '...#.#...'
  ],
  contrast: [
    '..#####..',
    '.##..###.',
    '##...####',
    '#....####',
    '#....####',
    '#....####',
    '##...####',
    '.##..###.',
    '..#####..'
  ],
  heart: [
    '.........',
    '.##...##.',
    '####.####',
    '#########',
    '#########',
    '.#######.',
    '..#####..',
    '...###...',
    '....#....'
  ]
}

/** Layout glyphs (11×11) generated from a cols×rows grid. */
export function layoutIcon(cols: number, rows: number): string[] {
  const cellSize = (n: number) => (n === 1 ? [11] : n === 2 ? [5, 5] : [3, 3, 3])
  const cw = cellSize(cols)
  const ch = cellSize(rows)
  const grid: string[][] = Array.from({ length: 11 }, () => Array(11).fill('.'))
  let y = 0
  for (let r = 0; r < rows; r++) {
    let x = 0
    for (let c = 0; c < cols; c++) {
      for (let yy = 0; yy < ch[r]; yy++) {
        for (let xx = 0; xx < cw[c]; xx++) {
          const edge = yy === 0 || xx === 0 || yy === ch[r] - 1 || xx === cw[c] - 1
          grid[y + yy][x + xx] = edge || cw[c] <= 3 || ch[r] <= 3 ? '#' : '.'
        }
      }
      x += cw[c] + 1
    }
    y += ch[r] + 1
  }
  return grid.map((r) => r.join(''))
}
