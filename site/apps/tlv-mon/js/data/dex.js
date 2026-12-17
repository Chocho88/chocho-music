// TLV-MON content file — the TLV-DEX (landmark entries: real history & culture facts).
// these get registered when you interact with landmarks on the map (bauhaus buildings,
// street-art walls, signs, the fountain...). collect 3 to pass the landlord's culture check.
// to add one: copy an entry, give it a new id, then point a map tile at it via
// "dexByTile" in maps.js.
window.TLV = window.TLV || { data: {} };

TLV.data.dex = {
  white_city: {
    title: "The White City", category: "Architecture",
    fact: "Tel Aviv has over 4,000 Bauhaus buildings — the largest concentration on earth. German-Jewish architects fleeing Europe in the 1930s brought the style here, and UNESCO declared it a World Heritage Site in 2003."
  },
  bauhaus_curves: {
    title: "Bauhaus, Israeli Remix", category: "Architecture",
    fact: "Local architects adapted Bauhaus for the Mediterranean: small windows against the sun, long shaded balconies, and buildings raised on pillars ('pilotis') so the sea breeze could flow underneath."
  },
  florentin_art: {
    title: "Florentin Street Art", category: "Street Art",
    fact: "Florentin's walls are an open-air gallery. Artists like Dede — famous for his bandage motif — made the neighborhood a graffiti capital. Pieces appear overnight, and artists and city crews fight an endless paint war."
  },
  dizengoff_fountain: {
    title: "Fire & Water Fountain", category: "History",
    fact: "Yaacov Agam's spinning fountain at Dizengoff Square (1986) shoots fire and water in sync with music. Locals argued about it for decades — then deeply missed it whenever it was taken away for renovations."
  },
  carmel_history: {
    title: "Shuk HaCarmel", category: "History",
    fact: "Open since 1920, the Carmel Market began with traders from the Yemenite quarter next door, Kerem HaTeimanim. Pro tip locals swear by: the best prices appear an hour before Friday closing."
  },
  hummus_lore: {
    title: "The Hummus Wars", category: "Food",
    fact: "Every Tel Avivian has one sworn-loyalty hummus spot and will defend it like family honor. Arguing about which is best is a recognized local sport with no winners, only casualties."
  },
  tlv_cats: {
    title: "Street Cats of Tel Aviv", category: "History",
    fact: "Tel Aviv has one of the densest street-cat populations in the world. Legend says cats were brought during the British Mandate to fight rats — the rats left, the cats stayed, and now they run the place."
  },
  rothschild_blvd: {
    title: "Rothschild Boulevard", category: "History",
    fact: "Tel Aviv's first street (1909), built on sand dunes and funded by a lottery of seashells. Israel's independence was declared at no. 16 in 1948. Today it's kiosks, e-scooters, and the priciest real estate in the country."
  },
  habima_sq: {
    title: "Habima Square", category: "Culture",
    fact: "Home of Habima, Israel's national theater, founded in Moscow in 1917 by Hebrew-speaking actors before moving to Tel Aviv. The square's sunken garden and white plaza were redesigned by artist Dani Karavan."
  },
  rabin_sq: {
    title: "Rabin Square", category: "History",
    fact: "Once called Kings of Israel Square, the city's biggest plaza was renamed for Prime Minister Yitzhak Rabin, who was assassinated here after a peace rally in November 1995. A quiet memorial marks the spot beside the brutalist city hall."
  },
  gordon_beach: {
    title: "Gordon Beach", category: "History",
    fact: "Tel Aviv's beach-culture headquarters. The Gordon saltwater pool opened in 1956, lifeguard towers govern the sand like tiny city-states, and the eternal tock-tock of matkot is the city's true national anthem."
  },
  teder_lore: {
    title: "Teder.FM", category: "Culture",
    fact: "What began as a pop-up internet radio station in a parking lot became Teder — a courtyard at the old Romano house where the whole city shows up for records, pizza, and the feeling that summer never has to end."
  },
  jaffa_clock: {
    title: "Jaffa Clock Tower", category: "History",
    fact: "Jaffa is one of the oldest ports on earth — thousands of years older than Tel Aviv, which grew out of it as a suburb in 1909. The clock tower was built around 1903 for the Ottoman sultan's jubilee; the old city's stone alleys now hold galleries and the country's best knafeh."
  },
  jaffa_flea: {
    title: "Shuk HaPishpeshim", category: "Culture",
    fact: "The Jaffa Flea Market — 'pishpeshim' literally means fleas. Persian rugs, dead people's records, brass junk and genuine treasure pile up in the same alley. By night the stalls become bars and the whole quarter turns into one long open-air party."
  }
};
