export interface DestinationCoordinates {
  lat: number;
  lng: number;
}

/**
 * Approximate landmark / town center coordinates for the 12 curated Odisha destinations.
 * Used for map orientation, route deep-links, and coordinate-based weather forecasts.
 * Does NOT represent street-level business listings or verified venue hours.
 */
export const ODISHA_DESTINATION_COORDINATES: Record<string, DestinationCoordinates> = {
  puri: { lat: 19.8135, lng: 85.8312 },
  konark: { lat: 19.8876, lng: 86.0945 },
  bhubaneswar: { lat: 20.2961, lng: 85.8245 },
  'chilika-lake': { lat: 19.6716, lng: 85.4414 },
  cuttack: { lat: 20.4625, lng: 85.883 },
  'similipal-national-park': { lat: 21.75, lng: 86.3333 },
  daringbadi: { lat: 19.9102, lng: 84.1328 },
  'gopalpur-beach': { lat: 19.2647, lng: 84.9061 },
  dhauli: { lat: 20.1924, lng: 85.8395 },
  'udayagiri-khandagiri-caves': { lat: 20.2633, lng: 85.7859 },
  'hirakud-dam': { lat: 21.5705, lng: 83.8712 },
  koraput: { lat: 18.8135, lng: 82.7123 },
};

export const ODISHA_DEFAULT_CENTER: DestinationCoordinates = {
  lat: 20.2961,
  lng: 85.8245,
};

export function getDestinationCoordinates(slug: string): DestinationCoordinates {
  return ODISHA_DESTINATION_COORDINATES[slug] ?? ODISHA_DEFAULT_CENTER;
}

/**
 * Curated indoor / sheltered / flexible alternative activities per Odisha destination
 * used when live forecasts show rain, thunderstorms, high heat, or strong coastal winds.
 */
export const WEATHER_ALTERNATIVE_ACTIVITIES: Record<
  string,
  {
    rainOrStorm: string[];
    highHeat: string[];
    strongWind: string[];
  }
> = {
  puri: {
    rainOrStorm: [
      'Visit Raghurajpur Heritage Crafts Village studios to watch Pattachitra artists work indoors.',
      'Explore covered craft emporiums and traditional Odia sweet shops along Bada Danda.',
      'Pause open beach walks until lightning and squalls pass.',
    ],
    highHeat: [
      'Schedule Shri Jagannath Temple darshan and Puri Golden Beach walks before 9:00 AM or after 5:00 PM.',
      'Use midday hours for shaded craft visits in Raghurajpur or indoor temple-cuisine dining.',
    ],
    strongWind: [
      'Stay clear of rough Bay of Bengal surf and enjoy breezy promenade walks from paved pathways.',
    ],
  },
  konark: {
    rainOrStorm: [
      'Spend time inside the ASI Archaeological Museum to examine preserved Sun Temple sculptures out of the rain.',
      'Visit nearby Konark craft workshops and sheltered interpretation galleries.',
    ],
    highHeat: [
      'Tour the open sandstone courtyard of Konark Sun Temple right after sunrise when shadows highlight the chariot carvings.',
      'Move indoors to the ASI Archaeological Museum during peak afternoon heat.',
    ],
    strongWind: [
      'Avoid exposed dunes at Chandrabhaga Beach during strong coastal gusts; stick to the temple museum and village stalls.',
    ],
  },
  bhubaneswar: {
    rainOrStorm: [
      'Explore Kala Bhoomi Odisha Crafts Museum and the Odisha State Museum for sheltered heritage immersion.',
      'Visit Boyanika handloom showrooms to browse Sambalpuri and Ikat textiles.',
    ],
    highHeat: [
      'Visit Lingaraj, Mukteswara, and Rajarani temples early in the morning before sandstone courtyards heat up.',
      'Reserve midday hours for the air-conditioned Odisha State Museum or Tribal Museum.',
    ],
    strongWind: [
      'Prioritize sheltered museum galleries and covered temple corridors over hilltop viewpoints.',
    ],
  },
  'chilika-lake': {
    rainOrStorm: [
      'Postpone open-water lagoon boating during heavy rain or thunderstorms and visit the Chilika interpretation centers at Barkul or Satapada.',
      'Use rainy intervals to sample local coastal cuisine at sheltered lakeside restaurants.',
    ],
    highHeat: [
      'Take early-morning birdwatching or dolphin-spotting boat rides before midday glare peaks on open water.',
    ],
    strongWind: [
      'Check local boatmen advisories before heading toward the sea mouth—choppy lagoon gusts may shorten safe boat crossings.',
    ],
  },
  cuttack: {
    rainOrStorm: [
      'Tour the Netaji Birthplace Museum and the indoor galleries of the Odisha Maritime Museum.',
      'Visit indoor Tarakasi silver filigree workshops in Nayasarak to observe artisans.',
    ],
    highHeat: [
      'Explore indoor museums and silver craft ateliers during midday, saving riverside walks for sunset.',
    ],
    strongWind: [
      'Focus on indoor museums and covered historic bazaar lanes instead of open Mahanadi embankments.',
    ],
  },
  'similipal-national-park': {
    rainOrStorm: [
      'Forest tracks to Barehipani and Joranda can turn slippery or close during heavy rain—confirm local forest department entry status and explore Baripada’s Jagannath temple and museum instead.',
    ],
    highHeat: [
      'Start permitted forest drives at first light and rest at shaded eco-tourism camps during midday.',
    ],
    strongWind: [
      'Avoid steep waterfall viewpoints in gusty conditions and stay on marked forest rest-house grounds.',
    ],
  },
  daringbadi: {
    rainOrStorm: [
      'Skip misty valley viewpoints and waterfall steps in heavy downpours; visit covered coffee-processing huts and local spice stalls.',
    ],
    highHeat: [
      'Walk shaded pine forests and coffee plantations during early morning or late afternoon.',
    ],
    strongWind: [
      'Enjoy sheltered plantation walks rather than exposed ridge viewpoints.',
    ],
  },
  'gopalpur-beach': {
    rainOrStorm: [
      'Trade beachside strolls for sheltered coastal cafes or a covered silk-weaving studio visit in nearby Berhampur (Brahmapur).',
    ],
    highHeat: [
      'Plan lighthouse views and shoreline walks at sunrise or sunset, resting indoors through midday.',
    ],
    strongWind: [
      'Keep back from strong surf along Gopalpur shore and visit sheltered heritage cafes or nearby Berhampur markets.',
    ],
  },
  dhauli: {
    rainOrStorm: [
      'Delay open-hilltop visits to the Shanti Stupa during storms and pair your time with Bhubaneswar’s Kala Bhoomi or State Museum nearby.',
    ],
    highHeat: [
      'Visit Dhauli Hill at sunrise or late afternoon when the marble stupa terrace is cool and breezy.',
    ],
    strongWind: [
      'Watch footing on the elevated stupa terrace during brisk winds and spend extra time at the sheltered Ashokan Rock Edict pavilion below.',
    ],
  },
  'udayagiri-khandagiri-caves': {
    rainOrStorm: [
      'Wet stone steps on the twin hills become slippery—pause climbing during heavy rain and visit nearby museums in Bhubaneswar.',
    ],
    highHeat: [
      'Climb the sandstone caves early in the morning with water and sun hats before rock faces absorb afternoon heat.',
    ],
    strongWind: [
      'Stick to lower-tier cave courtyards like Rani Gumpha rather than the exposed hilltop summit in strong gusts.',
    ],
  },
  'hirakud-dam': {
    rainOrStorm: [
      'Skip exposed watchtowers (Gandhi Minar / Jawahar Minar) during thunderstorms; visit Sambalpur’s handloom weaving cooperatives and Samaleswari Temple precinct.',
    ],
    highHeat: [
      'Drive the dam dyke road near sunset and reserve midday for air-conditioned dining or indoor Sambalpuri handloom shopping.',
    ],
    strongWind: [
      'Use caution on open dam watchtowers during gusty winds and view the reservoir from sheltered pull-outs.',
    ],
  },
  koraput: {
    rainOrStorm: [
      'Avoid winding mountain drives to Deomali or slippery Duduma waterfall trails in heavy rain; visit the Tribal Museum in Koraput and Sabara Srikhetra.',
    ],
    highHeat: [
      'Schedule valley viewpoints and coffee estates for cool early mornings and visit the Tribal Museum midday.',
    ],
    strongWind: [
      'Stay clear of exposed Deomali ridge tops in high gusts and enjoy sheltered town heritage stops.',
    ],
  },
};
