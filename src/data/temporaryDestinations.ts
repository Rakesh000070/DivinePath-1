import type {
  BudgetTierSlug,
  Destination,
  OdishaRegionSlug,
} from '@/src/types/destination';

/**
 * TEMPORARY PHASE 3 LOCAL DATASET
 * -------------------------------
 * Backend APIs and MongoDB connectivity are not configured in this repository yet.
 * This clearly separated dataset supplies factually grounded Odisha destination data
 * until replaced by live backend API endpoints in a later phase.
 *
 * Guidelines upheld:
 * - No invented ratings, ticket prices, transport schedules, or opening hours.
 * - Qualitative budget tiers only (planning orientation, not live pricing).
 * - Transparent attribution for generated editorial visual assets.
 */

export const ODISHA_REGIONS: { slug: OdishaRegionSlug; label: string }[] = [
  { slug: 'coastal-odisha', label: 'Coastal Odisha' },
  { slug: 'central-odisha', label: 'Central Odisha' },
  { slug: 'northern-odisha', label: 'Northern Odisha' },
  { slug: 'western-odisha', label: 'Western Odisha' },
  { slug: 'southern-coast', label: 'Southern Coast' },
  { slug: 'southern-highlands', label: 'Southern Highlands' },
];

export const BUDGET_TIERS: {
  slug: BudgetTierSlug;
  label: string;
  description: string;
}[] = [
  {
    slug: 'budget-friendly',
    label: 'Budget-friendly',
    description: 'Well suited for economical stays, public rail/bus hubs, and low-cost sightseeing',
  },
  {
    slug: 'mid-range',
    label: 'Mid-range',
    description: 'Balanced mix of standard hotels, regional transfers, and guided excursions',
  },
  {
    slug: 'comfort-resort',
    label: 'Comfort & resort',
    description: 'Relaxed coastal or retreat properties suited for slower leisure stays',
  },
];

const EDITORIAL_IMAGE_ATTRIBUTION =
  'AI-generated editorial visual · Odisha Explorer AI Archive';

/** Legacy Phase 2 slugs mapped to canonical Phase 3 slugs so old links stay valid. */
export const DESTINATION_SLUG_ALIASES: Record<string, string> = {
  'puri-jagannath-temple': 'puri',
  'konark-sun-temple': 'konark',
  'bhubaneswar-temple-heritage': 'bhubaneswar',
  'gopalpur-on-sea': 'gopalpur-beach',
};

export const TEMPORARY_DESTINATIONS: Destination[] = [
  {
    id: 'odisha-puri',
    slug: 'puri',
    name: 'Puri',
    location: 'Puri, Coastal Odisha',
    district: 'Puri District',
    regionSlug: 'coastal-odisha',
    region: 'Coastal Odisha',
    category: 'temples-pilgrimage',
    categoryLabel: 'Temples and pilgrimage',
    budgetTier: 'budget-friendly',
    budgetTierLabel: 'Budget-friendly',
    shortDescription:
      'One of India’s revered Char Dham pilgrimage towns, uniting the 12th-century Shri Jagannath Temple with a wide Bay of Bengal shoreline.',
    overview:
      'Puri pairs centuries-old spiritual devotion with lively Bay of Bengal coastal rhythms. Visitors walk along Bada Danda (Grand Road) toward the iconic Shri Jagannath Temple precinct, experience traditional Odia temple cuisine, and unwind along golden beaches where wooden country boats set out at dawn.',
    attractions: [
      {
        name: 'Shri Jagannath Temple & Bada Danda',
        summary:
          'Monumental 12th-century Kalinga temple complex and historic processional avenue central to Odisha’s cultural life.',
      },
      {
        name: 'Puri Golden Beach',
        summary:
          'Wide shoreline popular for sunrise walks, traditional fishing hamlets, and evening sea breezes.',
      },
      {
        name: 'Raghurajpur Heritage Crafts Village',
        summary:
          'Nearby artisan village celebrated for Pattachitra scroll painting, palm-leaf engraving, and Gotipua heritage.',
      },
      {
        name: 'Gundicha Temple & Narendra Tank',
        summary:
          'Historic sacred precincts tied closely to Puri’s annual Rath Yatra traditions.',
      },
    ],
    suggestedDuration: '2–3 days',
    suggestedDaysMin: 2,
    suggestedDaysMax: 3,
    seasonalGuidance:
      'Cooler months from October through February offer the most comfortable coastal breezes for walking and sightseeing. Monsoon months bring vibrant Rath Yatra crowds and humid weather.',
    travelStyle: 'Pilgrimage, coastal walks, craft excursions, and family circuits',
    travelTips: [
      'Confirm current Shri Jagannath Temple entry customs, dress guidelines, and locker rules before visiting.',
      'Begin beach walks and temple visits early in the morning to avoid midday coastal heat and peak crowds.',
      'Pair Puri with Konark along the scenic Marine Drive for an unhurried coastal loop.',
    ],
    nearbySlugs: ['konark', 'chilika-lake', 'bhubaneswar', 'dhauli'],
    image: '/src/assets/images/dest_puri_coast_1795890487863.jpg',
    imageAlt:
      'Early morning sunrise over Puri beach in Odisha with wooden fishing boats resting along the warm shoreline',
    imageAttribution: EDITORIAL_IMAGE_ATTRIBUTION,
    featured: true,
  },
  {
    id: 'odisha-konark',
    slug: 'konark',
    name: 'Konark',
    location: 'Konark, Puri District',
    district: 'Puri District',
    regionSlug: 'coastal-odisha',
    region: 'Coastal Odisha',
    category: 'heritage-architecture',
    categoryLabel: 'Heritage and architecture',
    budgetTier: 'budget-friendly',
    budgetTierLabel: 'Budget-friendly',
    shortDescription:
      'Home to the 13th-century UNESCO World Heritage Sun Temple, sculpted as a monumental sandstone chariot of Surya beside the Bay of Bengal.',
    overview:
      'Commissioned by King Narasimhadeva I of the Eastern Ganga dynasty, Konark represents the pinnacle of Kalinga temple stone carving. Twenty-four finely detailed chariot wheels, mythological friezes, and courtyard sculptures stand just minutes from Chandrabhaga Beach and the palm-lined Puri–Konark Marine Drive.',
    attractions: [
      {
        name: 'Konark Sun Temple',
        summary:
          'UNESCO World Heritage monument renowned for its colossal stone chariot wheels and intricate sandstone reliefs.',
      },
      {
        name: 'ASI Archaeological Museum',
        summary:
          'Curated museum preserving sculpted sandstone panels, lintels, and architectural fragments from the temple complex.',
      },
      {
        name: 'Chandrabhaga Beach',
        summary:
          'Quiet coastal stretch close to the temple complex known for open horizons and tranquil sunrises.',
      },
      {
        name: 'Puri–Konark Marine Drive',
        summary:
          'Scenic coastal roadway flanked by casuarina groves and wildlife sanctuary stretches.',
      },
    ],
    suggestedDuration: 'Half day – 1 day',
    suggestedDaysMin: 0.5,
    suggestedDaysMax: 1,
    seasonalGuidance:
      'October to March brings pleasant daytime temperatures for open-air monument walks. Early morning and late afternoon sunlight reveal the stone carvings in greatest detail.',
    travelStyle: 'Architecture, photography, and Golden Triangle day trips',
    travelTips: [
      'Hire an authorized heritage guide or read architectural notes beforehand to appreciate the sundial chariot wheels.',
      'Carry sun protection and drinking water, as the sandstone courtyard has limited shade.',
      'Combine Konark easily as a day trip from Puri or Bhubaneswar along the Golden Triangle route.',
    ],
    nearbySlugs: ['puri', 'bhubaneswar', 'dhauli', 'chilika-lake'],
    image: '/src/assets/images/hero_konark_odisha_1795890487400.jpg',
    imageAlt:
      'Intricately carved sandstone chariot wheel of the Konark Sun Temple in Odisha illuminated by golden sunrise',
    imageAttribution: EDITORIAL_IMAGE_ATTRIBUTION,
    featured: true,
  },
  {
    id: 'odisha-bhubaneswar',
    slug: 'bhubaneswar',
    name: 'Bhubaneswar',
    location: 'Bhubaneswar, Khordha District',
    district: 'Khordha District',
    regionSlug: 'central-odisha',
    region: 'Central Odisha',
    category: 'heritage-architecture',
    categoryLabel: 'Heritage and architecture',
    budgetTier: 'mid-range',
    budgetTierLabel: 'Mid-range',
    shortDescription:
      'Odisha’s capital and historic "Temple City," bridging a thousand years of Kalinga architecture with museums and modern connectivity.',
    overview:
      'Serving as Odisha’s primary rail and air gateway, Bhubaneswar balances tree-lined urban boulevards with the ancient Ekamra Kshetra heritage zone. Within Old Town, soaring sandstone temples such as Lingaraj, Mukteswara, and Rajarani trace the evolution of Kalinga architecture alongside vibrant handloom and craft museums.',
    attractions: [
      {
        name: 'Lingaraj Temple & Bindusagar Lake',
        summary:
          'Landmark 11th-century Kalinga temple rising above Old Town’s historic sacred tank and stone lanes.',
      },
      {
        name: 'Mukteswara & Rajarani Temples',
        summary:
          'Celebrated for delicate torana archways, rhythmic sandstone carvings, and landscaped garden courtyards.',
      },
      {
        name: 'Kala Bhoomi Odisha Crafts Museum',
        summary:
          'Thoughtfully curated museum showcasing Odisha’s handlooms, Pattachitra art, metalwork, and tribal crafts.',
      },
      {
        name: 'Odisha State Museum',
        summary:
          'Regional archive of Kalinga sculpture, palm-leaf manuscripts, epigraphy, and natural history.',
      },
    ],
    suggestedDuration: '2 days',
    suggestedDaysMin: 2,
    suggestedDaysMax: 2,
    seasonalGuidance:
      'November to February offers mild, pleasant weather for Old Town heritage walks and museum visits. Summer afternoons can be hot, so plan outdoor exploration early.',
    travelStyle: 'Heritage walks, museums, Odia cuisine, and primary transit hub',
    travelTips: [
      'Explore Old Town temples on foot in the early morning when courtyards are calm and shaded.',
      'Note that inner sanctum entry rules differ across living shrines such as Lingaraj Temple; verify locally.',
      'Use Bhubaneswar as your base for half-day trips to Dhauli, Udayagiri and Khandagiri Caves, and Cuttack.',
    ],
    nearbySlugs: ['dhauli', 'udayagiri-khandagiri-caves', 'cuttack', 'puri', 'konark'],
    image: '/src/assets/images/dest_bhubaneswar_temple_1795890488999.jpg',
    imageAlt:
      'Carved ochre sandstone Kalinga temple spires in Old Town Bhubaneswar surrounded by courtyards and green trees',
    imageAttribution: EDITORIAL_IMAGE_ATTRIBUTION,
    featured: true,
  },
  {
    id: 'odisha-chilika-lake',
    slug: 'chilika-lake',
    name: 'Chilika Lake',
    location: 'Satapada, Barkul & Mangalajodi',
    district: 'Puri, Khordha & Ganjam Districts',
    regionSlug: 'coastal-odisha',
    region: 'Coastal Odisha',
    category: 'wildlife-nature',
    categoryLabel: 'Wildlife and nature',
    budgetTier: 'mid-range',
    budgetTierLabel: 'Mid-range',
    shortDescription:
      'Asia’s largest brackish water lagoon, famed for winter migratory bird marshes, calm island corridors, and Irrawaddy dolphin habitats.',
    overview:
      'Where coastal rivers meet the Bay of Bengal, Chilika Lake forms a Ramsar-recognized wetland supporting rich biodiversity and traditional fishing communities. Travellers access distinct sectors via Mangalajodi for silent birding boats, Satapada near the sea mouth, or Barkul and Rambha along the scenic southern shore.',
    attractions: [
      {
        name: 'Mangalajodi Bird Sanctuary Marshes',
        summary:
          'Community-stewarded wetland channels explored by quiet bamboo-poled boats during winter birding season.',
      },
      {
        name: 'Satapada Lagoon & Sea Mouth',
        summary:
          'Scenic sandbar corridors and open lagoon channels known for Irrawaddy dolphin sightings.',
      },
      {
        name: 'Kalijai Island',
        summary:
          'Revered island shrine set amid broad open lagoon waters framed by distant hills.',
      },
      {
        name: 'Rambha & Barkul Bays',
        summary:
          'Peaceful southern lagoon shorelines overlooking wooded islands and quiet coves.',
      },
    ],
    suggestedDuration: '1–2 days',
    suggestedDaysMin: 1,
    suggestedDaysMax: 2,
    seasonalGuidance:
      'November to February is peak season when migratory waterfowl gather across Nalabana and Mangalajodi. Early mornings offer glassy water and the highest bird activity.',
    travelStyle: 'Eco-tourism, birdwatching, photography, and slow lagoon travel',
    travelTips: [
      'Choose your entry point carefully: Satapada pairs closely with Puri, while Mangalajodi and Barkul lie along the Bhubaneswar–Gopalpur highway.',
      'Carry binoculars, sun protection, and a light layer for breezy morning boat journeys.',
      'Use official community boat associations and follow low-noise wildlife viewing practices.',
    ],
    nearbySlugs: ['puri', 'gopalpur-beach', 'bhubaneswar', 'konark'],
    image: '/src/assets/images/dest_chilika_lake_1795890489423.jpg',
    imageAlt:
      'Wooden country boat gliding across calm golden waters of Chilika Lake in Odisha with migratory birds in flight',
    imageAttribution: EDITORIAL_IMAGE_ATTRIBUTION,
    featured: true,
  },
  {
    id: 'odisha-cuttack',
    slug: 'cuttack',
    name: 'Cuttack',
    location: 'Cuttack, Central Odisha',
    district: 'Cuttack District',
    regionSlug: 'central-odisha',
    region: 'Central Odisha',
    category: 'arts-crafts-culture',
    categoryLabel: 'Arts, crafts, and local culture',
    budgetTier: 'budget-friendly',
    budgetTierLabel: 'Budget-friendly',
    shortDescription:
      'Odisha’s millennium-old former capital between the Mahanadi and Kathajodi rivers, celebrated for Tarakasi silver filigree and street food.',
    overview:
      'Set at the deltaic fork of the Mahanadi and Kathajodi rivers, Cuttack is known across India as the Silver City. Its heritage blends historic stone fort gateways, maritime trade festivals such as Bali Yatra, intricate Tarakasi silver workshops, and some of Odisha’s most beloved culinary lanes.',
    attractions: [
      {
        name: 'Barabati Fort Gateway & Moat',
        summary:
          'Remnants of the historic 14th-century riverfront citadel and carved sandstone entrance arch.',
      },
      {
        name: 'Tarakasi Silver Filigree Workshops',
        summary:
          'Traditional artisan studios crafting delicate GI-recognized silver wire jewellery and decorative motifs.',
      },
      {
        name: 'Netaji Birthplace Museum',
        summary:
          'Preserved Janakinath Bhawan heritage house chronicling the early life of Netaji Subhas Chandra Bose.',
      },
      {
        name: 'Odisha Maritime Museum',
        summary:
          'Riverfront museum highlighting ancient Kalinga seafaring, boatbuilding, and Southeast Asian trade links.',
      },
    ],
    suggestedDuration: '1 day',
    suggestedDaysMin: 1,
    suggestedDaysMax: 1,
    seasonalGuidance:
      'October to February brings comfortable weather for heritage walks and artisan lanes. Autumn festivals—including Durga Puja and Kartik Purnima’s Bali Yatra—showcase Cuttack at its most festive.',
    travelStyle: 'Craft heritage, local street food, history, and twin-city day trips',
    travelTips: [
      'Cuttack is an easy half-day or full-day trip from neighboring Bhubaneswar via road or local rail.',
      'Sample signature local dishes like Dahibara Aloodum from popular morning vendors in central neighbourhoods.',
      'Visit artisan cooperatives or established workshops if purchasing authentic Tarakasi silverwork.',
    ],
    nearbySlugs: ['bhubaneswar', 'udayagiri-khandagiri-caves', 'dhauli'],
    image: '/src/assets/images/dest_cuttack_barabati_1795892836046.jpg',
    imageAlt:
      'Historic carved sandstone Barabati Fort gateway beside the calm Mahanadi riverfront in Cuttack, Odisha',
    imageAttribution: EDITORIAL_IMAGE_ATTRIBUTION,
    featured: false,
  },
  {
    id: 'odisha-similipal',
    slug: 'similipal-national-park',
    name: 'Similipal National Park',
    location: 'Mayurbhanj, Northern Odisha',
    district: 'Mayurbhanj District',
    regionSlug: 'northern-odisha',
    region: 'Northern Odisha',
    category: 'wildlife-nature',
    categoryLabel: 'Wildlife and nature',
    budgetTier: 'mid-range',
    budgetTierLabel: 'Mid-range',
    shortDescription:
      'A vast UNESCO-recognized biosphere reserve of dense sal forests, misty meadows, and towering cascades in Mayurbhanj.',
    overview:
      'Spanning wooded hills and river valleys in northern Odisha, Similipal National Park protects rich tropical biodiversity, orchids, and dramatic forest gorges. Travellers enter via Baripada or Jashipur gateways to view towering waterfalls such as Barehipani and Joranda and stay in community-managed eco-tourism camps.',
    attractions: [
      {
        name: 'Barehipani Waterfall',
        summary:
          'Two-tiered forest cascade plunging down sheer wooded cliffs inside the reserve’s core landscape.',
      },
      {
        name: 'Joranda Waterfall',
        summary:
          'Single-drop waterfall framed by deep green sal canopy and rocky valley viewpoints.',
      },
      {
        name: 'Community Eco-Tourism Nature Camps',
        summary:
          'Forest lodges at gateways such as Jamuani, Gudgudia, and Ramatirtha supporting local stewardship.',
      },
      {
        name: 'Baripada Heritage & Chhau Traditions',
        summary:
          'Nearby district headquarters known for Mayurbhanj Chhau dance and regional royal architecture.',
      },
    ],
    suggestedDuration: '2–3 days',
    suggestedDaysMin: 2,
    suggestedDaysMax: 3,
    seasonalGuidance:
      'Forest entry is strictly seasonal and typically closes during peak monsoon months. Post-monsoon and winter months offer lush greenery, flowing waterfalls, and pleasant forest air.',
    travelStyle: 'Eco-tourism, wildlife sanctuaries, forest lodges, and nature photography',
    travelTips: [
      'Always verify official forest department opening dates, permit procedures, and vehicle requirements well before travelling.',
      'Pack neutral-colored clothing, sturdy walking shoes, and warm layers for cool winter forest mornings.',
      'Plan sufficient road transfer time from Bhubaneswar, Balasore, or Baripada rather than rushing a single day.',
    ],
    nearbySlugs: ['cuttack', 'bhubaneswar'],
    image: '/src/assets/images/dest_similipal_forest_1795890489415.jpg',
    imageAlt:
      'Tall waterfall cascading down misty cliffs surrounded by dense emerald sal forests in Similipal National Park, Odisha',
    imageAttribution: EDITORIAL_IMAGE_ATTRIBUTION,
    featured: true,
  },
  {
    id: 'odisha-daringbadi',
    slug: 'daringbadi',
    name: 'Daringbadi',
    location: 'Kandhamal, Eastern Ghats',
    district: 'Kandhamal District',
    regionSlug: 'southern-highlands',
    region: 'Southern Highlands',
    category: 'waterfalls-hills',
    categoryLabel: 'Waterfalls and hill destinations',
    budgetTier: 'mid-range',
    budgetTierLabel: 'Mid-range',
    shortDescription:
      'A tranquil highland plateau in Kandhamal framed by pine forests, coffee and spice plantations, woodland waterfalls, and winter mists.',
    overview:
      'Perched in the Eastern Ghats of Kandhamal district, Daringbadi offers a cool, forested retreat distinct from Odisha’s coastal plains. Winding hill roads weave past aromatic coffee and black pepper groves, GI-tagged Kandhamal turmeric fields, valley viewpoints, and secluded waterfalls.',
    attractions: [
      {
        name: 'Hill View Park & Sunset Point',
        summary:
          'Elevated ridge viewpoints looking out over rolling green valleys and morning mist.',
      },
      {
        name: 'Coffee & Black Pepper Plantations',
        summary:
          'Shaded highland estates showcasing Kandhamal’s organic forest agriculture and spice cultivation.',
      },
      {
        name: 'Midubanda & Putudi Waterfalls',
        summary:
          'Scenic woodland cascades set among rocky streams and dense hill foliage.',
      },
      {
        name: 'Pine Forest Groves & Nature Camps',
        summary:
          'Quiet pine-lined roads and eco-retreats ideal for unhurried highland walks.',
      },
    ],
    suggestedDuration: '2 days',
    suggestedDaysMin: 2,
    suggestedDaysMax: 2,
    seasonalGuidance:
      'October to February brings crisp highland air, mist-filled mornings, and cool winter evenings. Post-monsoon months keep the surrounding valleys and waterfalls especially vibrant.',
    travelStyle: 'Hill-station retreats, scenic drives, nature walks, and slow weekends',
    travelTips: [
      'Pack light woollens during winter, as highland nights in Kandhamal can drop noticeably cooler than coastal towns.',
      'Approach via Berhampur or Phulbani during daylight hours to enjoy the winding ghat roads safely.',
      'Respect local customs when visiting Kandhamal’s weekly rural markets and forest villages.',
    ],
    nearbySlugs: ['gopalpur-beach', 'chilika-lake', 'koraput'],
    image: '/src/assets/images/dest_daringbadi_hills_1795890490050.jpg',
    imageAlt:
      'Misty dawn light over pine-covered ridges and terraced green valleys in Daringbadi, Eastern Ghats of Odisha',
    imageAttribution: EDITORIAL_IMAGE_ATTRIBUTION,
    featured: true,
  },
  {
    id: 'odisha-gopalpur-beach',
    slug: 'gopalpur-beach',
    name: 'Gopalpur Beach',
    location: 'Gopalpur-on-Sea, Ganjam District',
    district: 'Ganjam District',
    regionSlug: 'southern-coast',
    region: 'Southern Coast',
    category: 'beaches-coastlines',
    categoryLabel: 'Beaches and coastlines',
    budgetTier: 'comfort-resort',
    budgetTierLabel: 'Comfort & resort',
    shortDescription:
      'A serene historic maritime town on Odisha’s southern coast featuring wide uncrowded sands, a classic lighthouse, and relaxed resorts.',
    overview:
      'Once an active port along the Bay of Bengal, Gopalpur Beach offers an unhurried coastal pace far quieter than busier urban shorelines. Palm-fringed sands, weathered port pillars, a red-and-white coastal lighthouse, and nearby Tampara Lake make it a rewarding southern Odisha base.',
    attractions: [
      {
        name: 'Gopalpur Beach Promenade',
        summary:
          'Expansive, calm shoreline suited for early morning walks, sunrise views, and relaxed coastal evenings.',
      },
      {
        name: 'Gopalpur Lighthouse',
        summary:
          'Landmark coastal tower overlooking the curving Bay of Bengal beach and fishing coves.',
      },
      {
        name: 'Tampara Lake',
        summary:
          'Scenic freshwater coastal lake nearby framed by casuarina trees and gentle hills.',
      },
      {
        name: 'Taratarini Hill Shrine (Regional Excursion)',
        summary:
          'Revered hilltop temple overlooking the Rushikulya River valley in Ganjam district.',
      },
    ],
    suggestedDuration: '1–2 days',
    suggestedDaysMin: 1,
    suggestedDaysMax: 2,
    seasonalGuidance:
      'October to March brings mild coastal temperatures and gentle sea breezes. Avoid peak summer afternoons and check coastal weather advisories during monsoon months.',
    travelStyle: 'Quiet beach retreats, coastal resorts, and southern Odisha circuits',
    travelTips: [
      'Berhampur (Brahmapur) is the nearest major railway station with convenient road transfers to Gopalpur.',
      'Follow local beach safety flags and avoid swimming in deep or unmonitored surf.',
      'Combine Gopalpur Beach easily with Chilika’s Rambha sector or a scenic drive up to Daringbadi.',
    ],
    nearbySlugs: ['chilika-lake', 'daringbadi', 'puri'],
    image: '/src/assets/images/dest_gopalpur_beach_1795892835010.jpg',
    imageAlt:
      'Tranquil golden hour view of Gopalpur Beach in southern Odisha with a red-and-white coastal lighthouse and calm surf',
    imageAttribution: EDITORIAL_IMAGE_ATTRIBUTION,
    featured: false,
  },
  {
    id: 'odisha-dhauli',
    slug: 'dhauli',
    name: 'Dhauli',
    location: 'Dhauli Hills, near Bhubaneswar',
    district: 'Khordha District',
    regionSlug: 'central-odisha',
    region: 'Central Odisha',
    category: 'heritage-architecture',
    categoryLabel: 'Heritage and architecture',
    budgetTier: 'budget-friendly',
    budgetTierLabel: 'Budget-friendly',
    shortDescription:
      'Historic hilltops beside the Daya River famed for Emperor Ashoka’s 3rd-century BCE rock edicts and the gleaming white Shanti Stupa.',
    overview:
      'Rising gently above the fertile plains of the Daya River just south of Bhubaneswar, Dhauli marks the landscape associated with the historic Kalinga War and Emperor Ashoka’s turn toward non-violence. Visitors encounter both ancient Mauryan rock edicts and the serene white Buddhist peace pagoda crowning the summit.',
    attractions: [
      {
        name: 'Dhauli Giri Shanti Stupa',
        summary:
          'White Buddhist peace pagoda built in the 1970s with carved panels depicting episodes from the Buddha’s life.',
      },
      {
        name: 'Ashokan Rock Edicts & Sculpted Elephant',
        summary:
          '3rd-century BCE Mauryan inscriptions and one of India’s earliest rock-cut elephant sculptures along the hillside.',
      },
      {
        name: 'Daya River Valley Panoramas',
        summary:
          'Sweeping hilltop views over emerald paddy fields and the winding river channel below.',
      },
      {
        name: 'Dhavaleswar Temple Precinct',
        summary:
          'Quiet hilltop shrine situated close to the pagoda grounds.',
      },
    ],
    suggestedDuration: 'Half day',
    suggestedDaysMin: 0.5,
    suggestedDaysMax: 0.5,
    seasonalGuidance:
      'Year-round accessibility from Bhubaneswar, with October to February providing cool sunrise and sunset breezes atop the hill.',
    travelStyle: 'Buddhist heritage, ancient history, and scenic half-day excursions',
    travelTips: [
      'Visit around sunrise or late afternoon for cooler temperatures and clear views across the Daya plains.',
      'Stop at the Ashokan rock edicts at the base of the hill before continuing up to the Shanti Stupa.',
      'Dhauli sits directly along the Bhubaneswar–Puri corridor, making it an effortless en-route stop.',
    ],
    nearbySlugs: ['bhubaneswar', 'udayagiri-khandagiri-caves', 'puri', 'konark'],
    image: '/src/assets/images/dest_dhauli_shanti_1795892837235.jpg',
    imageAlt:
      'White Dhauli Shanti Stupa peace pagoda perched on a green hill overlooking the winding Daya River plains in Odisha',
    imageAttribution: EDITORIAL_IMAGE_ATTRIBUTION,
    featured: false,
  },
  {
    id: 'odisha-udayagiri-khandagiri',
    slug: 'udayagiri-khandagiri-caves',
    name: 'Udayagiri and Khandagiri Caves',
    location: 'Bhubaneswar Outskirts, Khordha',
    district: 'Khordha District',
    regionSlug: 'central-odisha',
    region: 'Central Odisha',
    category: 'heritage-architecture',
    categoryLabel: 'Heritage and architecture',
    budgetTier: 'budget-friendly',
    budgetTierLabel: 'Budget-friendly',
    shortDescription:
      'Twin sandstone hills honeycombed with 2nd-century BCE rock-cut Jain monastic caves carved under King Kharavela.',
    overview:
      'Standing opposite one another on the western edge of Bhubaneswar, Udayagiri ("Sunrise Hill") and Khandagiri ("Broken Hill") preserve dozens of ornate rock-cut shelters carved for ancient Jain ascetics. Two-storey pillared verandahs, royal processional friezes, and the famous Hathigumpha inscription make this one of eastern India’s foremost archaeological sites.',
    attractions: [
      {
        name: 'Rani Gumpha (Queen’s Cave)',
        summary:
          'Expansive double-storeyed rock-cut monastery adorned with narrative friezes, dancers, and guardian figures.',
      },
      {
        name: 'Hathigumpha Inscription',
        summary:
          'Historic Brahmi rock inscription recording the reign and public works of Kalinga King Kharavela.',
      },
      {
        name: 'Ganesh Gumpha & Bagh Gumpha',
        summary:
          'Distinctive caves featuring sculpted guardian elephants and a dramatic tiger-jaw carved entrance.',
      },
      {
        name: 'Khandagiri Summit Jain Shrine',
        summary:
          'Elevated hilltop temple offering panoramic vistas across Bhubaneswar’s skyline and surrounding greenery.',
      },
    ],
    suggestedDuration: 'Half day',
    suggestedDaysMin: 0.5,
    suggestedDaysMax: 0.5,
    seasonalGuidance:
      'Cooler morning hours from October through March are ideal for climbing the carved stone steps comfortably.',
    travelStyle: 'Archaeology, rock-cut architecture, and half-day city heritage',
    travelTips: [
      'Wear breathable walking shoes suited for uneven sandstone steps between cave tiers.',
      'Keep snacks tucked away in closed bags, as resident troops of monkeys are common around the hill paths.',
      'Pair with Old Town Bhubaneswar temples or Dhauli for a complete day of Kalinga history.',
    ],
    nearbySlugs: ['bhubaneswar', 'dhauli', 'cuttack'],
    image: '/src/assets/images/dest_udayagiri_caves_1795892838897.jpg',
    imageAlt:
      'Ancient rock-cut sandstone pillars and sculpted verandahs of the Udayagiri and Khandagiri Caves in Odisha',
    imageAttribution: EDITORIAL_IMAGE_ATTRIBUTION,
    featured: false,
  },
  {
    id: 'odisha-hirakud-dam',
    slug: 'hirakud-dam',
    name: 'Hirakud Dam',
    location: 'Sambalpur, Western Odisha',
    district: 'Sambalpur District',
    regionSlug: 'western-odisha',
    region: 'Western Odisha',
    category: 'waterfalls-hills',
    categoryLabel: 'Waterfalls and hill destinations',
    budgetTier: 'budget-friendly',
    budgetTierLabel: 'Budget-friendly',
    shortDescription:
      'One of the world’s longest earthen dams spanning the mighty Mahanadi River, surrounded by vast reservoir vistas and western Odisha hills.',
    overview:
      'Built across the Mahanadi River near Sambalpur, Hirakud Dam is a landmark of modern Indian engineering set amid striking natural scenery. From hilltop watchtowers such as Gandhi Minar and Nehru Minar, visitors gaze across an inland sea framed by wooded ridges, nearby Debrigarh Wildlife Sanctuary, and Sambalpuri handloom heritage.',
    attractions: [
      {
        name: 'Gandhi Minar & Nehru Minar Viewpoints',
        summary:
          'Twin observation towers overlooking the sweeping earthen embankment and glistening Mahanadi reservoir.',
      },
      {
        name: 'Debrigarh Wildlife Sanctuary',
        summary:
          'Forested peninsula bordering the reservoir known for scenic woodland trails and dry-deciduous biodiversity.',
      },
      {
        name: 'Samaleswari Temple, Sambalpur',
        summary:
          'Revered riverfront shrine honoring Maa Samaleswari, deeply woven into western Odisha’s cultural identity.',
      },
      {
        name: 'Sambalpuri Handloom Markets',
        summary:
          'Regional weaving centres showcasing iconic tie-dyed ikat textiles crafted across western Odisha.',
      },
    ],
    suggestedDuration: '1–2 days',
    suggestedDaysMin: 1,
    suggestedDaysMax: 2,
    seasonalGuidance:
      'October to February brings pleasant weather and migratory birds along the reservoir shore. Post-monsoon months display the reservoir at dramatic high-water levels.',
    travelStyle: 'Scenic viewpoints, western Odisha road trips, wildlife, and handlooms',
    travelTips: [
      'Sambalpur is well connected by rail from Bhubaneswar and western corridors, making it a convenient regional hub.',
      'Check local viewpoint and sanctuary access guidelines on arrival, as restricted zones exist around active dam structures.',
      'Visit Gandhi Minar toward late afternoon for soft golden reflections over the reservoir.',
    ],
    nearbySlugs: ['cuttack', 'bhubaneswar'],
    image: '/src/assets/images/dest_hirakud_dam_1795892839452.jpg',
    imageAlt:
      'Sweeping golden sunset view of Hirakud Dam and the vast shimmering Mahanadi reservoir surrounded by hills in Sambalpur, Odisha',
    imageAttribution: EDITORIAL_IMAGE_ATTRIBUTION,
    featured: false,
  },
  {
    id: 'odisha-koraput',
    slug: 'koraput',
    name: 'Koraput',
    location: 'Koraput, Eastern Ghats Highlands',
    district: 'Koraput District',
    regionSlug: 'southern-highlands',
    region: 'Southern Highlands',
    category: 'arts-crafts-culture',
    categoryLabel: 'Arts, crafts, and local culture',
    budgetTier: 'mid-range',
    budgetTierLabel: 'Mid-range',
    shortDescription:
      'A lush highland district in Odisha’s Eastern Ghats famed for Deomali’s peaks, cascading Duduma falls, specialty coffee, and tribal heritage.',
    overview:
      'Set amid emerald terraced valleys and cloud-kissed ridges in southern Odisha, Koraput blends dramatic mountain geography with deeply rooted indigenous heritage. Visitors discover Odisha’s highest peak at Deomali, visit the Tribal Museum at Sabara Srikhetra, taste locally grown Koraput Arabica coffee, and explore cascading ghat waterfalls.',
    attractions: [
      {
        name: 'Deomali Peak',
        summary:
          'Odisha’s highest mountain summit in the Eastern Ghats, celebrated for sweeping ridge panoramas and crisp dawn skies.',
      },
      {
        name: 'Sabara Srikhetra & Tribal Museum',
        summary:
          'Cultural complex and museum presenting the art, music, weaving, and traditions of southern Odisha’s communities.',
      },
      {
        name: 'Duduma Waterfall',
        summary:
          'Dramatic waterfall along the Machkund River surrounded by steep green gorges.',
      },
      {
        name: 'Gupteswar Cave Shrine & Kolab Reservoir',
        summary:
          'Limestone forest cave shrine and peaceful highland waters set amid Sal-forested hills.',
      },
    ],
    suggestedDuration: '2–3 days',
    suggestedDaysMin: 2,
    suggestedDaysMax: 3,
    seasonalGuidance:
      'October to February brings clear valley views, cool highland mornings, and comfortable trekking weather. Post-monsoon months paint the terraced hills brilliant green.',
    travelStyle: 'Highland landscapes, cultural heritage, coffee trails, and slow travel',
    travelTips: [
      'Allow unhurried road travel between Koraput, Jeypore, Deomali, and Duduma, as winding hill roads take longer than flat plains.',
      'Approach local communities and weekly haats with cultural sensitivity; always ask permission before photographing people.',
      'Consider overnight rail connections to Koraput or Visakhapatnam corridors when planning southern Odisha loops.',
    ],
    nearbySlugs: ['daringbadi', 'gopalpur-beach'],
    image: '/src/assets/images/dest_koraput_hills_1795892841542.jpg',
    imageAlt:
      'Emerald terraced valleys, winding hill roads, and misty Eastern Ghats ridges in Koraput, southern Odisha',
    imageAttribution: EDITORIAL_IMAGE_ATTRIBUTION,
    featured: false,
  },
];
