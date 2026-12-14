export interface ShowcaseEntry {
  slug: string;
  tab: string;
  chipLabel: string;
  accent: string; // "r,g,b"
  name: string;
  links: string[];
  textItems: string[];
}

export const SHOWCASE: ShowcaseEntry[] = [
  {
    slug: 'hatha-yoga',
    tab: 'Workout',
    chipLabel: 'WORKOUT',
    accent: '255,111,99',
    name: 'Hatha Yoga',
    links: ['urbanyogis.net', 'unionyogaco.com', 'bentyogaco.com', 'wellnessliving.com', 'hotyogamillcreek.com', 'blissyogastudios.org', 'sparkhotyogastudio.com', 'yogasanctuarystudio.com'],
    textItems: [],
  },
  {
    slug: 'guitar',
    tab: 'Music',
    chipLabel: 'MUSIC',
    accent: '196,125,255',
    name: 'Guitar',
    links: ['snocomusic.com', 'friendly-frets.com', 'thearksnohomish.com', 'joshhalbertlessons.com', 'bigfootmusic.com', '44school.com', 'cascademusicstudios.com'],
    textItems: [],
  },
  {
    slug: 'book-clubs',
    tab: 'Groups',
    chipLabel: 'GROUPS',
    accent: '102,171,255',
    name: 'Book Clubs',
    links: ['sno-isle.org', 'meetup.com', 'snohomishforequity.org', 'bookclubs.com', 'womansbookclub.org', 'echolakecommunity.org', 'wanderlustbooklounge.com', 'webebookn.com'],
    textItems: [],
  },
  {
    slug: 'judkins-park',
    tab: 'Light Rail',
    chipLabel: 'LIGHT RAIL',
    accent: '86,210,235',
    name: 'Judkins Park',
    links: ['naamnw.org'],
    textItems: ['Skate Park', 'Benevenuto Viewpoint', 'Jimi Hendrix Park'],
  },
];
