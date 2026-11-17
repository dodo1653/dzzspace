// Workspace emblems: hand-drawn 16×16 objects in full colour. Rows are fills
// only; the engine adds the dark outline and the top-left block lighting.
import type { SpriteDef } from './engine'

const INK = '#09090d'

export const EMBLEM_SPRITES: Record<string, SpriteDef> = {
  // a little CRT with a phosphor prompt
  crt: {
    pal: { C: '#bdb6a5', c: '#8c8576', S: '#0d2219', s: '#16382a', g: '#62e3a2', r: '#e2574a', K: '#5c574d' },
    outline: INK,
    bevel: 'CK',
    rows: [
      '................',
      '.CCCCCCCCCCCCCC.',
      '.CsSSSSSSSSSSSC.',
      '.CSgSggSSSSSSSC.',
      '.CSSSSSSSSSSSSC.',
      '.CSggSgggSggSSC.',
      '.CSSSSSSSSSSSSC.',
      '.CSgSgggSSSSSSC.',
      '.CSSSSSSSSSSSSC.',
      '.CSgggSSggSSSSC.',
      '.CCCCCCCCCCCCCC.',
      '.CcccccccccccrC.',
      '.cccccccccccccc.',
      '......KKKK......',
      '....KKKKKKKK....',
      '................'
    ]
  },

  // 3.5" floppy: shutter, label, write-protect notch
  floppy: {
    pal: { B: '#3a4d8c', b: '#27345f', M: '#c9cdd5', m: '#5d636e', L: '#ece6d8', l: '#a39c8c', r: '#d65a4a' },
    outline: INK,
    bevel: 'BM',
    rows: [
      '................',
      '.BBBBMMMMMMMBB..',
      '.BBBBMMmmMMMBBB.',
      '.BBBBMMmmMMMBBB.',
      '.BBBBMMmmMMMBBB.',
      '.BBBBMMMMMMMBBB.',
      '.BBBBBBBBBBBBBB.',
      '.BBLLLLLLLLLLBB.',
      '.BBLrrrrrrrrLBB.',
      '.BBLLLLLLLLLLBB.',
      '.BBLllllllLLLBB.',
      '.BBLLLLLLLLLLBB.',
      '.BBLlllllLLLLBB.',
      '.BBLLLLLLLLLLBB.',
      '.bbbbbbbbbbbbbb.',
      '................'
    ]
  },

  // compact cassette with two reels
  cassette: {
    pal: { K: '#2d2a31', k: '#45414b', Y: '#e6c46a', y: '#d2733d', W: '#121014', R: '#d8d0bf', t: '#6e4b2f' },
    outline: INK,
    bevel: 'Kk',
    rows: [
      '................',
      '................',
      '.KKKKKKKKKKKKKK.',
      '.KYYYYYYYYYYYYK.',
      '.KyyyyyyyyyyyyK.',
      '.KYWWWWWWWWWWYK.',
      '.KYWRRWttWRRWYK.',
      '.KYWRRWttWRRWYK.',
      '.KYWWWWWWWWWWYK.',
      '.KYYYYYYYYYYYYK.',
      '.KKKKKKKKKKKKKK.',
      '.KKkkkkkkkkkkKK.',
      '.KKkKKKKKKKKkKK.',
      '.KKKKKKKKKKKKKK.',
      '................',
      '................'
    ]
  },

  // an orange escape-style keycap with a prompt legend
  keycap: {
    pal: { O: '#e58a58', o: '#b45f3a', q: '#743c24', L: '#fbe8d6' },
    outline: INK,
    bevel: 'O',
    rows: [
      '................',
      '................',
      '...OOOOOOOOOO...',
      '..OOOOOOOOOOOO..',
      '..OOLOOOOOOOOO..',
      '..OOOLOOOOOOOO..',
      '..OOLOOLLLLOOO..',
      '..OOOOOOOOOOOO..',
      '..OOOOOOOOOOOO..',
      '.ooOOOOOOOOOOoo.',
      '.oooooooooooooo.',
      '.oooooooooooooo.',
      '.qqqqqqqqqqqqqq.',
      '................',
      '................',
      '................'
    ]
  },

  // an iron lantern with a warm core
  lantern: {
    pal: { F: '#35302b', G: '#ffd98a', g: '#ff9a3c', w: '#fff3cf' },
    outline: INK,
    bevel: 'F',
    rows: [
      '................',
      '......FFFF......',
      '.....F....F.....',
      '....FFFFFFFF....',
      '...FFFFFFFFFF...',
      '....FGGFFGGF....',
      '....FGwFFwGF....',
      '....FGgFFgGF....',
      '....FggFFggF....',
      '....FggFFggF....',
      '....FGgFFgGF....',
      '....FGGFFGGF....',
      '...FFFFFFFFFF...',
      '....FFFFFFFF....',
      '................',
      '................'
    ]
  },

  // a round potion: cork, glass neck, violet draught and bubbles
  potion: {
    pal: { C: '#b07f4c', c: '#73512f', G: '#bfe0e8', P: '#a84fd3', p: '#6f2c99', h: '#f1d4ff', b: '#e3b2fb' },
    outline: INK,
    bevel: 'C',
    rows: [
      '................',
      '......CCCC......',
      '......cccc......',
      '.......GG.......',
      '.......GG.......',
      '.....GGGGGG.....',
      '....GGGGGGGG....',
      '...GPPPPPPPPG...',
      '..GPPhPPbPPPPG..',
      '..GPhPPPPPPPpG..',
      '..GPPPPPbPPPpG..',
      '..GPPPPPPPPppG..',
      '...GPPPPPPppG...',
      '....GppppppG....',
      '.....GGGGGG.....',
      '................'
    ]
  },

  // an hourglass mid-pour
  hourglass: {
    pal: { W: '#8b5b35', w: '#5c3a20', G: '#c6dde4', S: '#e8c27a', s: '#c4923c' },
    outline: INK,
    bevel: 'W',
    rows: [
      '................',
      '..WWWWWWWWWWWW..',
      '..wwwwwwwwwwww..',
      '...W.GGGGGG.W...',
      '...W.GSSSSG.W...',
      '...W..GSSG..W...',
      '...W...GG...W...',
      '...W...SG...W...',
      '...W..GsSG..W...',
      '...W.GGsSGG.W...',
      '...W.GSSSSG.W...',
      '..wwwwwwwwwwww..',
      '..WWWWWWWWWWWW..',
      '................',
      '................',
      '................'
    ]
  },

  // a dripping candle on a brass dish
  candle: {
    pal: { Y: '#ffe08a', y: '#ff9a3b', k: '#3a2a20', W: '#efe6d2', w: '#c8bca2', D: '#c09a52', d: '#7d6230' },
    outline: INK,
    bevel: 'WD',
    rows: [
      '................',
      '.......Y........',
      '......YYY.......',
      '......YyY.......',
      '.......y........',
      '.......k........',
      '.....WWWWww.....',
      '....WWWWWww.....',
      '....WWWWWww.....',
      '.....WWWWww.....',
      '.....WWWWww.....',
      '.....WWWWww.....',
      '..DDDDDDDDDDDD..',
      '...dddddddddd...',
      '................',
      '................'
    ]
  },

  // a glazed mug with a cream band and steam
  mug: {
    pal: { M: '#3f8088', m: '#285158', b: '#e9dfc8', c: '#3a2317', s: '#8d8c99' },
    outline: INK,
    bevel: 'M',
    rows: [
      '................',
      '....s...s.......',
      '.....s...s......',
      '....s...s.......',
      '................',
      '..MMMMMMMMMM....',
      '..MccccccccM....',
      '..MMMMMMMMMMMMM.',
      '..MMMMMMMMMM..M.',
      '..MbbbbbbbbM..M.',
      '..MMMMMMMMMMMMM.',
      '..MMMMMMMMMM....',
      '...mmmmmmmm.....',
      '................',
      '................',
      '................'
    ]
  },

  // a burgundy spellbook with a gilt sigil and clasp
  book: {
    pal: { B: '#6b2f40', b: '#44202b', P: '#ebe0c7', p: '#bcae90', G: '#e1b55a' },
    outline: INK,
    bevel: 'B',
    rows: [
      '................',
      '................',
      '..BBBBBBBBBBB...',
      '..bBBBBBBBBBBP..',
      '..bBBBBGBBBBBP..',
      '..bBBBGBGBBBBP..',
      '..bBBGBBBGBBBP..',
      '..bBBBGBGBBBGG..',
      '..bBBBBGBBBBGP..',
      '..bBBBBBBBBBBP..',
      '..bBBBBBBBBBBP..',
      '..bBBBBBBBBBBp..',
      '..bbbbbbbbbbbp..',
      '...PPPPPPPPPPp..',
      '................',
      '................'
    ]
  },

  // a pale skull
  skull: {
    pal: { W: '#e9e2d0', w: '#b5ab93', e: '#1b1519' },
    outline: INK,
    bevel: 'W',
    rows: [
      '................',
      '................',
      '.....WWWWWW.....',
      '....WWWWWWWW....',
      '...WWWWWWWWWW...',
      '...WWWWWWWWWw...',
      '...WeeWWWWeew...',
      '...WeeWWWWeew...',
      '...WWWWeeWWWw...',
      '....WWWWWWWw....',
      '.....WwWwWw.....',
      '.....WwWwWw.....',
      '......wwww......',
      '................',
      '................',
      '................'
    ]
  },

  // a black cat, sitting, tail up
  cat: {
    pal: { K: '#25212c', y: '#e9d35a', p: '#d48b9b' },
    outline: '#4d4759',
    bevel: 'K',
    rows: [
      '................',
      '....K.....K.....',
      '....KK...KK.....',
      '....KKKKKKK.....',
      '....KyKKKyK.....',
      '....KKKpKKK.....',
      '.....KKKKK......',
      '.....KKKKKK.....',
      '....KKKKKKKK....',
      '....KKKKKKKK..K.',
      '....KKKKKKKKK.K.',
      '...KKKKKKKKKK.K.',
      '...KKKKKKKKKKK..',
      '....KK.KK.KKK...',
      '................',
      '................'
    ]
  },

  // a cluster of crystal shards on a stone
  crystal: {
    pal: { C: '#86e6e1', c: '#3ea5b4', d: '#23607a', w: '#e8fffd', R: '#4c4752', r: '#2f2b35' },
    outline: INK,
    bevel: 'R',
    rows: [
      '................',
      '.......w........',
      '......wCc.......',
      '......CCc.......',
      '......CCcd......',
      '..w...CCcd..w...',
      '..Cc..CCcd.wCc..',
      '..CCcdCCcd.CCcd.',
      '..CCcdCCcdcCCcd.',
      '..CCcdCCcdCCCcd.',
      '..CCcdCCcdCCCcd.',
      '.RRRRRRRRRRRRRR.',
      '.RRRRRRRRRRRRRr.',
      '..rrrrrrrrrrrr..',
      '................',
      '................'
    ]
  },

  // fly agaric
  mushroom: {
    pal: { R: '#d6463a', r: '#9a2b24', W: '#f3ece0', S: '#efe6d2', s: '#c4b79d', g: '#d8cbb0', G: '#557f45', q: '#3b5a31' },
    outline: INK,
    bevel: 'RS',
    rows: [
      '................',
      '................',
      '.....RRRRRR.....',
      '...RRWWRRRRRR...',
      '..RRRWWRRRWRRR..',
      '.RRRRRRRRRRRRRr.',
      '.RWRRRRRWWRRRrr.',
      '.RRRRRRRRWRRrrr.',
      '..rrgggggggrrr..',
      '......SSSs......',
      '......SSSs......',
      '.....SSSSss.....',
      '.....SSSSss.....',
      '...GGSSSSsGG....',
      '..GqGGGGGGqGG...',
      '................'
    ]
  },

  // a windswept bonsai in a glazed pot
  bonsai: {
    pal: { L: '#5e9a5b', l: '#3e6e44', h: '#94c97f', T: '#6e4c33', t: '#4a3223', P: '#5b7290', p: '#3d4c63' },
    outline: INK,
    bevel: 'LP',
    rows: [
      '................',
      '....LLhL........',
      '..LLhLLLLl..LhL.',
      '.LLLLLLLlll.LLLl',
      '..lllLLll..LLll.',
      '.....tT...lll...',
      '......TT..T.....',
      '.......TTT......',
      '......TTT.......',
      '.....TTt........',
      '.....TT.........',
      '..PPPPPPPPPPPP..',
      '..PPPPPPPPPPPP..',
      '...pppppppppp...',
      '....p......p....',
      '................'
    ]
  },

  // a kohaku koi seen from the side
  koi: {
    pal: { W: '#f3ede3', O: '#e2683c', o: '#b2482a', f: '#f2b796', e: '#151515' },
    outline: INK,
    bevel: 'W',
    rows: [
      '................',
      '................',
      '................',
      '......OOo.......',
      '.....OOOOo......',
      '...WWWOOWWWW..f.',
      '..WWWWOWWWOOWff.',
      '.WeWWWWWWWOOOWff',
      '..WWWWWWWWWWWff.',
      '...WWWOOWWWWW.f.',
      '.....WWWWWWW....',
      '......ff..ff....',
      '................',
      '................',
      '................',
      '................'
    ]
  },

  // a luna moth with eyespots and long tails
  moth: {
    pal: { M: '#a9e3c3', m: '#6bb38e', E: '#e6ad4a', B: '#ece5d2', A: '#c8b67a' },
    outline: INK,
    bevel: 'M',
    rows: [
      '................',
      '....A......A....',
      '.....A....A.....',
      '.MMMM.A..A.MMMM.',
      '.MMMMM.BB.MMMMM.',
      '.MmEMMMBBMMMEmM.',
      '.MMMMMMBBMMMMMM.',
      '..MMMMMBBMMMMM..',
      '..mMMMMBBMMMMm..',
      '...mMMMBBMMMm...',
      '....MMMBBMMM....',
      '....mMm..mMm....',
      '....mM....Mm....',
      '....m......m....',
      '...m........m...',
      '................'
    ]
  },

  // a ringed planet
  planet: {
    pal: { P: '#d0915f', p: '#9a6040', h: '#f0c08f', R: '#e9dab4', r: '#a8987a' },
    outline: INK,
    bevel: 'P',
    rows: [
      '................',
      '................',
      '.....PPPPPP.....',
      '....PPhhPPPP....',
      '...PPhPPPPPPP...',
      '...ppppppppppp..',
      'RR.PPPPPPPPPPP.R',
      'rRRRPPPPPPPPRRRr',
      '..rrRRRRRRRRrr..',
      '...ppppppppppp..',
      '....PPPPPPPPP...',
      '.....ppppppp....',
      '................',
      '................',
      '................',
      '................'
    ]
  }
}

export const EMBLEMS = [
  'crt', 'floppy', 'cassette', 'keycap', 'mug', 'lantern',
  'candle', 'hourglass', 'potion', 'book', 'skull', 'crystal',
  'mushroom', 'bonsai', 'koi', 'moth', 'cat', 'planet'
]

/** names from the old 9×9 glyph set, mapped onto the new objects */
export const LEGACY_EMBLEMS: Record<string, string> = {
  terminal: 'crt',
  diamond: 'crystal',
  star: 'planet',
  flame: 'candle',
  leaf: 'bonsai',
  bolt: 'keycap',
  crown: 'book',
  moon: 'moth',
  chest: 'cassette',
  flask: 'potion',
  rocket: 'hourglass',
  heart: 'koi'
}
