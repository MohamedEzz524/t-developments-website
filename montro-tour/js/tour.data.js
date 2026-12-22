/* Montro Residence — tour layout.
   360° views come from the existing Montro tour (tools/fetch_tour.py).
   yaw: degrees, 0 = the view's start, positive = to the right.
   pitch: degrees, positive = up.
   Aerial coordinates are pixels in assets/tour/aerial_full.jpg (2887 × 1646).
   To place a new spot, open the site with ?edit in the URL and click in a 360° view:
   the yaw and pitch are shown on screen and copied to the clipboard. */
window.MONTRO_TOUR = {
  aerial: {
    image: "assets/tour/aerial_full.webp",
    small: "assets/tour/aerial_s.jpg",
    w: 2887, h: 1646,
    buildings: [
      { id: "C5", kind: "res", mark: [1105, 300],
        poly: [[825, 390], [930, 325], [1000, 295], [1160, 258], [1260, 295], [1262, 445], [1210, 465], [1160, 450], [1070, 480], [1020, 450], [980, 415]] },
      { id: "C6", kind: "res", mark: [905, 445],
        poly: [[805, 445], [890, 410], [980, 435], [1070, 490], [1100, 530], [1100, 630], [1070, 680], [1000, 745], [945, 745], [855, 680], [810, 600]] },
      { id: "central", kind: "soon", label: "Residences", sub: "Plans on request", mark: [1480, 365],
        poly: [[1338, 500], [1390, 375], [1430, 350], [1572, 360], [1575, 480], [1550, 540], [1545, 670], [1480, 705], [1370, 685], [1340, 630]] },
      { id: "D4", kind: "res", mark: [1548, 190],
        poly: [[1460, 195], [1530, 168], [1632, 210], [1632, 300], [1585, 342], [1490, 348], [1468, 300]] },
      { id: "B1", kind: "res", mark: [1390, 800],
        poly: [[1170, 825], [1240, 760], [1420, 730], [1480, 700], [1600, 678], [1652, 720], [1652, 900], [1550, 965], [1430, 1070], [1330, 1105], [1290, 1085], [1212, 970]] },
      { id: "hotel", kind: "hotel", label: "Swiss Inn", sub: "4-star hotel", mark: [2110, 470],
        poly: [[1668, 310], [1760, 262], [1862, 298], [2032, 390], [2040, 450], [2130, 440], [2282, 512], [2272, 620], [2200, 670], [2140, 705], [2080, 760], [2000, 822], [1850, 812], [1788, 760], [1785, 660], [1830, 580], [1680, 530], [1662, 430]] }
    ],
    panos: ["P1", "P3", "P5", "P6", "P8", "P10", "P11"],
    amenities: [
      { id: "swimming-pool", at: [1215, 572] },
      { id: "meditation-yoga", at: [1335, 505] },
      { id: "outdoor-gym", at: [1180, 700] },
      { id: "kids-area", at: [1105, 790] },
      { id: "infinity-pool", at: [1800, 622] },
      { id: "business-lounge", at: [1990, 530] },
      { id: "concierge", at: [2165, 700] },
      { id: "ev-charging", at: [1858, 826] },
      { id: "rooftop-lounge", at: [1450, 790] }
    ]
  },

  panos: {
    P1: { name: "Main gate drive", at: [1737, 802], yaw: -25, pitch: 2,
      links: [{ to: "P3", yaw: 10.16, pitch: -11.24 }, { to: "P9", yaw: -55.31, pitch: -16.8 }],
      spots: [
        { b: "B1", yaw: -106, pitch: 21 }, { b: "central", yaw: -6, pitch: 16 }, { b: "hotel", yaw: 100, pitch: 13 },
        { a: "kids-area", yaw: -56, pitch: 1 }
      ] },
    P2: { name: "Hotel lane", yaw: -100, pitch: 2,
      links: [{ to: "P3", yaw: -175.14, pitch: -6.56 }, { to: "P4", yaw: -47.67, pitch: -8.64 }],
      spots: [] },
    P3: { name: "Hotel garden", at: [1660, 556], yaw: -55, pitch: 4,
      links: [{ to: "P2", yaw: 42.98, pitch: -10.38 }, { to: "P1", yaw: -136.41, pitch: -6.73 }],
      spots: [{ b: "central", yaw: -70, pitch: 21 }, { b: "hotel", yaw: 90, pitch: 24 }, { b: "B1", yaw: -124, pitch: 8 }] },
    P4: { name: "Inner boulevard", yaw: -20, pitch: 2,
      links: [{ to: "P2", yaw: -153.95, pitch: -11.24 }, { to: "P5", yaw: 67.99, pitch: -23.23 }, { to: "P1", yaw: -88.13, pitch: -7.08 }, { to: "P11", yaw: 87.61, pitch: -5.51 }],
      spots: [] },
    P5: { name: "Lagoon pool & yoga lawn", at: [1304, 477], yaw: -45, pitch: 0,
      links: [{ to: "P4", yaw: -169.23, pitch: -17.67 }, { to: "P6", yaw: 25.27, pitch: -15.24 }, { to: "P7", yaw: -114.18, pitch: -14.89 }],
      spots: [{ a: "meditation-yoga", yaw: 144, pitch: -17 }, { a: "swimming-pool", yaw: -42, pitch: -8 }] },
    P6: { name: "Lagoon pool", at: [1147, 541], yaw: -105, pitch: 2,
      links: [{ to: "P8", yaw: -2.69, pitch: -14.37 }, { to: "P5", yaw: -172.88, pitch: -17.84 }],
      spots: [{ a: "swimming-pool", yaw: -100, pitch: -4 }] },
    P7: { name: "Pool deck", yaw: 0, pitch: 2,
      links: [{ to: "P5", yaw: 111.75, pitch: -24.1 }, { to: "P8", yaw: -72.68, pitch: -12.29 }, { to: "P6", yaw: 44.89, pitch: -17.84 }],
      spots: [{ a: "swimming-pool", yaw: 12, pitch: -8 }] },
    P8: { name: "Garden & outdoor gym", at: [1211, 654], yaw: -70, pitch: 2,
      links: [{ to: "P6", yaw: 79.97, pitch: -16.8 }, { to: "P7", yaw: -131.03, pitch: -14.72 }, { to: "P9", yaw: -37.6, pitch: -11.94 }],
      spots: [{ a: "outdoor-gym", yaw: -84, pitch: -2 }, { a: "swimming-pool", yaw: 140, pitch: -6 }] },
    P9: { name: "Kids' garden", yaw: -30, pitch: 2,
      links: [{ to: "P8", yaw: 167.15, pitch: -18.19 }, { to: "P10", yaw: -2.69, pitch: -18.02 }],
      spots: [{ a: "kids-area", yaw: -50, pitch: 1 }] },
    P10: { name: "Spa pools", at: [1028, 932], yaw: 15, pitch: 4,
      links: [{ to: "P9", yaw: -30.82, pitch: -14.2 }, { to: "P11", yaw: -86.4, pitch: -8.29 }],
      spots: [{ b: "B1", yaw: 44, pitch: 29 }, { b: "C6", yaw: -68, pitch: 21 }] },
    P11: { name: "Residences entrance", at: [777, 558], yaw: 10, pitch: 4,
      links: [{ to: "P10", yaw: 93.52, pitch: -9.51 }, { to: "P4", yaw: -62.26, pitch: -12.11 }],
      spots: [{ b: "C6", yaw: 22, pitch: 22 }] }
  },
  order: ["P1", "P3", "P2", "P4", "P5", "P7", "P6", "P8", "P9", "P10", "P11"],

  amenities: {
    "swimming-pool": { name: "Swimming pool", icon: "pool", img: "amenities/swimming-pool", pano: "P6", text: "The central lagoon pool, wrapped in landscaped gardens, sun decks and a poolside lounge." },
    "infinity-pool": { name: "Infinity pool", icon: "pool", img: "amenities/infinity-pool", text: "A pool that runs to the edge of its deck, with open views over the gardens." },
    "meditation-yoga": { name: "Meditation & yoga", icon: "yoga", img: "amenities/meditation-yoga", pano: "P5", text: "Calm garden lawns and decks set aside for yoga, stretching and meditation." },
    "outdoor-gym": { name: "Outdoor gym", icon: "gym", img: "amenities/outdoor-gym", pano: "P8", text: "Open-air fitness equipment in the gardens, alongside an indoor gym for residents." },
    "kids-area": { name: "Kids area", icon: "kids", img: "amenities/kids-area", pano: "P9", text: "A safe, shaded play area set within the landscaped courtyard." },
    "rooftop-lounge": { name: "Rooftop lounge", icon: "lounge", img: "amenities/rooftop-lounge", text: "Shaded rooftop terraces with soft seating, greenery and sunset views." },
    "business-lounge": { name: "Business lounge & working spaces", icon: "work", img: "amenities/business-lounge", text: "A quiet, hotel-run lounge and fully equipped work areas, steps from your front door." },
    "concierge": { name: "Concierge services", icon: "bell", img: "amenities/concierge", text: "Swiss Inn's front desk and concierge, available 24/7 for residents and guests." },
    "ev-charging": { name: "EV charging stations", icon: "ev", img: "amenities/ev-charging", text: "Electric vehicle charging points, alongside underground resident parking." }
  }
};
