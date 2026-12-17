// TLV-MON content file — battle TYPES (like fire/water in pokemon, tel aviv edition).
// the chart is a circle: VIBES > HUSTLE > OLD-SCHOOL > STREET > VIBES. BALAGAN is neutral chaos.
// "strongVs" means double damage against that type (and half damage coming back).
window.TLV = window.TLV || { data: {} };

TLV.data.types = {
  vibes:     { name: "Vibes",      color: "#c084fc", strongVs: ["hustle"],    blurb: "art, irony, oat milk" },
  hustle:    { name: "Hustle",     color: "#fbbf24", strongVs: ["oldschool"], blurb: "exits, equity, standups" },
  oldschool: { name: "Old-School", color: "#60a5fa", strongVs: ["street"],    blurb: "guilt, wisdom, elbows" },
  street:    { name: "Street",     color: "#34d399", strongVs: ["vibes"],     blurb: "spray cans, shuk shouts" },
  balagan:   { name: "Balagan",    color: "#f87171", strongVs: [],            blurb: "pure chaos, neutral vs all" }
};
