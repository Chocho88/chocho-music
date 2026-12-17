// TLV-MON content file — MAPS (the city itself).
// each map is rows of letters; each letter is a 16x16 tile. the legend is TLV.data.tiles.
//   walkable: G grass • . path • R road • C crowd (random encounters!) • D door/warp • _ floor
//   solid:    T tree • B building • H bauhaus (TLV-DEX!) • A art wall (TLV-DEX!) • S stall
//             W water • F fence • ! sign • # wall • K counter
// "warps" teleport you when you step on that x,y. "npcs" places characters from characters.js.
// "dexByTile" links a tile letter to a TLV-DEX entry — press A facing it to register the fact.
window.TLV = window.TLV || { data: {} };

TLV.data.tiles = {
  "G": { kind: "grass",    solid: false },
  ".": { kind: "path",     solid: false },
  "R": { kind: "road",     solid: false },
  "C": { kind: "crowd",    solid: false, encounter: true },
  "T": { kind: "tree",     solid: true },
  "B": { kind: "building", solid: true },
  "H": { kind: "bauhaus",  solid: true },
  "A": { kind: "artwall",  solid: true },
  "S": { kind: "stall",    solid: true },
  "W": { kind: "water",    solid: true },
  "F": { kind: "fence",    solid: true },
  "!": { kind: "sign",     solid: true },
  "D": { kind: "door",     solid: false },
  "_": { kind: "floor",    solid: false },
  "#": { kind: "wall",     solid: true },
  "K": { kind: "counter",  solid: true },
  "N": { kind: "sand",     solid: false },
  "U": { kind: "umbrella", solid: true },
  "L": { kind: "tower",    solid: true },
  "Z": { kind: "speaker",  solid: true },
  "Y": { kind: "stage",    solid: true }
};

TLV.data.maps = {

  rothschild: {
    name: "ROTHSCHILD BLVD",
    tiles: [
      "TTTTTTTTDTTTTTTTTTTT",
      "TGGGGGGG.GGGGGGGGGGT",
      "TGHHGGGG.GGGHHGGBBBT",
      "TG..GGGG.GGG..GG.D.T",
      "T..................T",
      "T.GTGGTGGTGGTGGTG..T",
      "T........!.........T",
      "D..................T",
      "T..................T",
      "T.GTGGTGGTGGTGGTG..T",
      "T..................T",
      "TGGHHGGGGGGGGHHGGGGT",
      "TGGGGGGGG.GGGGGGGGGT",
      "TTTTTTTTTDTTTTTTTTTT"
    ],
    dexByTile: { "H": "white_city", "!": "rothschild_blvd" },
    overlays: [
      { flag: "act1_done", value: false, tiles: [[9, 4, "Z"], [11, 4, "Z"]] }
    ],
    warps: [
      { x: 8,  y: 0,  to: "habima",     tx: 9,  ty: 12 },
      { x: 17, y: 3,  to: "hummus_avi", tx: 6,  ty: 6 },
      { x: 0,  y: 7,  to: "carmel",     tx: 18, ty: 7 },
      { x: 9,  y: 13, to: "florentin",  tx: 9,  ty: 1 }
    ],
    npcs: [
      { char: "savta",    x: 11, y: 6,  level: 0 },
      { char: "tech_bro", x: 8,  y: 2,  level: 7 },
      { char: "hitechist", x: 16, y: 6, level: 9 },
      { char: "hipster",  x: 4,  y: 8,  level: 6 },
      { char: "tlv_cat",  x: 14, y: 10, level: 5 }
    ]
  },

  carmel: {
    name: "CARMEL MARKET",
    tiles: [
      "TTTTTTTTTTTTTTTTTTTT",
      "TGGGGGGGGGGGGGGGGGGT",
      "TGSSSSGSSSSGSSSSGGGT",
      "TGCCCCCCCCCCCCCCCGGT",
      "TGCCCCCCCCCCCCCCCGGT",
      "TGSSSSGSSSSGSSSSGGGT",
      "D..................T",
      "T..................D",
      "TGSSSSGSSSSGSSSSGGGT",
      "TGCCCCCCCCCCCCCCCGGT",
      "TGCCCCCCCCCCCCCCCGGT",
      "TGSSSSGSSSSGSSSSGGGT",
      "TG!...............GT",
      "TTTTTTTTTTTTTTTTTTTT"
    ],
    dexByTile: { "!": "carmel_history" },
    overlays: [
      { flag: "carmel_freed", value: false, tiles: [[9, 6, "Z"], [9, 7, "Z"]] }
    ],
    encounters: ["polania", "tlv_cat", "market_vendor", "wolt_rider"],
    warps: [
      { x: 19, y: 7, to: "rothschild",   tx: 1,  ty: 7 },
      { x: 0,  y: 6, to: "gordon_beach", tx: 18, ty: 7 }
    ],
    npcs: [
      { char: "market_vendor", x: 6,  y: 6, level: 7 },
      { char: "juice_guy",     x: 12, y: 6, level: 6 },
      { char: "empire_grunt",  x: 10, y: 7, level: 6, hideWhen: "carmel_freed" }
    ]
  },

  florentin: {
    name: "FLORENTIN",
    tiles: [
      "TTTTTTTTTDTTTTTTTTTT",
      "T..................T",
      "TAAAAG....GAAAAAGGGT",
      "T..................T",
      "TGGRRRRRRRRRRRRRGGGT",
      "TGGRRRRRRRRRRRRRGGGT",
      "T..................T",
      "TAAAAAG....GAAAAGGGT",
      "T..................T",
      "T.....F.F.F.F......T",
      "T..................T",
      "TGGGGGGGGGGGGGGGGGGT",
      "TGGGGGGGGGGGGGGGGDGT",
      "TTTTTTTTTTTTTTTTTTTT"
    ],
    dexByTile: { "A": "florentin_art" },
    warps: [
      { x: 9,  y: 0,  to: "rothschild", tx: 9,  ty: 12 },
      { x: 17, y: 12, to: "teder",      tx: 7,  ty: 8 }
    ],
    npcs: [
      { char: "florentin_skater", x: 8,  y: 10, level: 7 },
      { char: "gen_z",            x: 11, y: 6,  level: 7 },
      { char: "extroverted_gays", x: 4,  y: 6,  level: 7 },
      { char: "wolt_rider",       x: 14, y: 8,  level: 6 }
    ]
  },

  dizengoff: {
    name: "DIZENGOFF CENTER",
    tiles: [
      "TTTTTTTTTTTTTTTTTTTT",
      "TBBBBBBBBBBBBBBBBBBT",
      "T..................T",
      "T..................T",
      "T.....WWWW.........T",
      "T.....WWWW.........T",
      "T..................T",
      "T.HH......HH.......T",
      "T..................T",
      "T..................T",
      "T..................D",
      "T..................T",
      "T..................T",
      "TTTTTTTTDTTTTTTTTTTT"
    ],
    dexByTile: { "H": "bauhaus_curves", "W": "dizengoff_fountain" },
    warps: [
      { x: 8,  y: 13, to: "rothschild", tx: 8, ty: 1 },
      { x: 19, y: 10, to: "habima",     tx: 1, ty: 7 }
    ],
    npcs: [
      { char: "finance_man", x: 4,  y: 9, level: 8 },
      { char: "landlord",    x: 10, y: 2, level: 10 },
      { char: "pilates_girl", x: 14, y: 7, level: 8 }
    ]
  },

  habima: {
    name: "HABIMA SQUARE",
    tiles: [
      "TTTTTTTTTDTTTTTTTTTT",
      "T..................T",
      "TBBBBBBBB..BBBBBBBBT",
      "T...!..............T",
      "T..................T",
      "T....WWW...........T",
      "T....WWW...........T",
      "D..................T",
      "T..................T",
      "T..GGG....GGG......T",
      "T..GGG....GGG......T",
      "T..................T",
      "T..................T",
      "TTTTTTTTTDTTTTTTTTTT"
    ],
    dexByTile: { "!": "habima_sq" },
    warps: [
      { x: 9, y: 0,  to: "kikar_rabin", tx: 9,  ty: 12 },
      { x: 0, y: 7,  to: "dizengoff",   tx: 18, ty: 10 },
      { x: 9, y: 13, to: "rothschild",  tx: 8,  ty: 1 }
    ],
    npcs: [
      { char: "theater_kid", x: 5, y: 8, level: 6 }
    ]
  },

  kikar_rabin: {
    name: "KIKAR RABIN",
    tiles: [
      "TTTTTTTTTTTTTTTTTTTT",
      "TBBBBBBBBBBBBBBBBBBT",
      "T.........!........T",
      "T..................T",
      "T....CCCCCCCC......T",
      "T....CCCCCCCC......T",
      "T..................T",
      "T..WWW.............T",
      "T..WWW.............T",
      "T..................T",
      "T.GG.....GG........T",
      "T..................T",
      "T..................T",
      "TTTTTTTTTDTTTTTTTTTT"
    ],
    dexByTile: { "!": "rabin_sq" },
    overlays: [
      { flag: "city_saved", value: false, tiles: [[8, 3, "Y"], [9, 3, "Y"], [10, 3, "Y"], [9, 2, "Z"]] }
    ],
    encounters: ["protest_regular", "pakach", "polania", "tlv_cat"],
    warps: [ { x: 9, y: 13, to: "habima", tx: 9, ty: 1 } ],
    npcs: [
      { char: "protest_regular", x: 7,  y: 6, level: 7 },
      { char: "pakach",          x: 14, y: 9, level: 7 },
      { char: "empire_captain",  x: 9,  y: 4, level: 9, hideWhen: "city_saved" }
    ]
  },

  teder: {
    name: "TEDER",
    tiles: [
      "################",
      "#______________#",
      "#_KKKK____!____#",
      "#______________#",
      "#______________#",
      "#__FF____FF____#",
      "#______________#",
      "#______________#",
      "#______________#",
      "#______D_______#",
      "################"
    ],
    dexByTile: { "!": "teder_lore" },
    overlays: [
      { flag: "teder_freed", value: false, tiles: [[8, 2, "Z"], [12, 2, "Z"]] },
      { flag: "city_saved",  value: true,  tiles: [[12, 2, "Y"]] }
    ],
    warps: [ { x: 7, y: 9, to: "florentin", tx: 17, ty: 11 } ],
    npcs: [
      { char: "dj",      x: 3,  y: 1, level: 8 },
      { char: "tlv_cat", x: 12, y: 4, level: 6 },
      { char: "empire_grunt", x: 9, y: 3, level: 8, hideWhen: "teder_freed" }
    ]
  },

  gordon_beach: {
    name: "GORDON BEACH",
    tiles: [
      "TTTTTTTTTTTTTTTTTTTT",
      "WWWWNNNNNNNNNNNNNNGT",
      "WWWNNNNNNNNNNNNNNNGT",
      "WWWWNNNNNNNNNNNNNNGT",
      "WWWNNNNNNUNNNNNNNNGT",
      "WWWWNNNNNNNNNNNNNNGT",
      "WWWNNNNNNNNNNNLNNNGT",
      "WWWWNNNNNNNNNNNNNN.D",
      "WWWNNNNNNNNNNNNNNNGT",
      "WWWWNNNUNNNNNNNNNNGT",
      "WWWNNNNNNNNNNNNNNNGT",
      "WWWWNNNNNNNNNNNNNNGT",
      "TTTTTTTTTTDTTTTTTTTT"
    ],
    dexByTile: { "L": "gordon_beach" },
    overlays: [
      { flag: "beach_freed", value: false, tiles: [[6, 6, "Z"]] }
    ],
    warps: [
      { x: 19, y: 7,  to: "carmel", tx: 1,  ty: 6 },
      { x: 10, y: 12, to: "jaffa",  tx: 9,  ty: 1 }   // walk south down the promenade
    ],
    npcs: [
      { char: "matkot_pro", x: 8,  y: 5, level: 0 },
      { char: "empire_grunt", x: 7,  y: 6, level: 7, hideWhen: "beach_freed" },
      { char: "lifeguard",  x: 12, y: 3, level: 8 },
      { char: "tlv_cat",    x: 16, y: 9, level: 7 },
      { char: "yoga_teacher", x: 13, y: 9, level: 8 },
      { char: "arsen",      x: 6,  y: 8, level: 14, requires: "apartment_secured" }
    ]
  },

  hummus_avi: {
    name: "HUMMUS AVI",
    indoor: true,
    tiles: [
      "############",
      "#__________#",
      "#KKKK__KKKK#",
      "#__________#",
      "#__________#",
      "#_!________#",
      "#__________#",
      "#_____D____#",
      "############"
    ],
    dexByTile: { "!": "hummus_lore" },
    warps: [ { x: 6, y: 7, to: "rothschild", tx: 17, ty: 4 } ],
    npcs: [ { char: "avi", x: 5, y: 1, level: 0 } ]
  },

  jaffa: {
    name: "OLD JAFFA",
    tiles: [
      "TTTTTTTTTDTTTTTTTTTT",
      "T..................T",
      "TBBBB!BBBGGGBBBBBBBT",
      "T..................T",
      "TGSSSGSSSGGSSSGSSSGT",
      "TCCCCCCCCCCCCCCCCCCT",
      "TCCCCCCCCCCCCCCCCCCT",
      "TGSSSGSSSGGSSSGSSSGT",
      "T..................T",
      "TA................AT",
      "T..................T",
      "TWWWWWWWWWWWWWWWWWWT",
      "TTTTTTTTTTTTTTTTTTTT"
    ],
    dexByTile: { "!": "jaffa_clock", "A": "jaffa_flea" },
    encounters: ["market_vendor", "polania", "tlv_cat", "hipster"],
    warps: [ { x: 9, y: 0, to: "gordon_beach", tx: 10, ty: 11 } ],
    npcs: [
      { char: "hipster",   x: 4,  y: 8,  level: 9 },
      { char: "juice_guy", x: 15, y: 8,  level: 9 },
      { char: "tlv_cat",   x: 9,  y: 10, level: 8 }
    ]
  }
};
