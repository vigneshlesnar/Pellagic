/**
 * Every word and number on the site lives here.
 *
 * Copy marked "live" is taken from pellagic.com as of December 2026. Nothing in
 * this file is a placeholder: where a fact was not published (years of
 * experience, project count, named case studies, package deliverables) the
 * field is left empty and the page simply does not show it.
 */

export const NAV = [
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Work', href: '#work' },
  { label: 'Packages', href: '#packages' },
  { label: 'Contact', href: '#contact' },
]

export type Stat = { label: string; value: number | null; prefix?: string; suffix?: string }

/** A stat with `value: null` is not rendered. Fill it in and it appears. */
export const STATS: Stat[] = [
  { label: 'Years of experience', value: null, suffix: '+' },
  { label: 'Projects completed', value: null, suffix: '+' },
  // live: "Managing ₹15L/mo in spend to generate ₹1Cr+ in monthly revenue."
  { label: 'Ad spend handled every month', value: 15, prefix: '₹', suffix: 'L' },
  { label: 'Monthly revenue generated from it', value: 1, prefix: '₹', suffix: 'Cr+' },
]

export type Service = { name: string; line: string; detail: string; includes: string[] }

export const SERVICES: Service[] = [
  {
    name: 'Brand Development',
    line: 'An identity that grows from the root and holds its shape under pressure.',
    detail: 'We start with who you are for and what you stand against, then build the name, look and voice outward from there.',
    includes: ['Positioning', 'Visual identity', 'Tone of voice', 'Brand guidelines'],
  },
  {
    name: 'Digital Marketing',
    line: 'We turn your brand into the current everyone gets pulled into.', // live
    detail: 'Channels, audiences and offers planned as one system, so every campaign adds pull to the next.',
    includes: ['Channel strategy', 'Paid campaigns', 'Audience research', 'Measurement'],
  },
  {
    name: 'Creative Designing',
    line: 'Visuals sharp enough to cut through a crowded feed.', // live
    detail: 'Design with a point of view, made for the place it will be seen and the job it has to do.',
    includes: ['Campaign design', 'Social creative', 'Print and packaging', 'Web design'],
  },
  {
    name: 'Video Production',
    line: 'Footage that moves people before they’ve even scrolled past.', // live
    detail: 'From the first idea to the final cut, shaped for the few seconds that decide whether anyone stays.',
    includes: ['Concept and script', 'Filming', 'Editing', 'Motion graphics'],
  },
  {
    name: 'Social Media Management',
    line: 'A living network around your brand, tended every day.',
    detail: 'Planning, publishing and conversation handled together, so your channels feel like one voice.',
    includes: ['Content calendar', 'Publishing', 'Community replies', 'Reporting'],
  },
  {
    name: 'SEO',
    line: 'We sound out what people are searching for, then help you surface.',
    detail: 'Technical health, useful content and search intent, mapped before a single page is changed.',
    includes: ['Site audit', 'Keyword mapping', 'On-page work', 'Content planning'],
  },
]

/** Also offered on the current site. Copy is live. */
export const MORE_SERVICES = [
  { name: 'Web Development', line: 'A digital home built to withstand any depth of traffic.' },
  { name: 'Performance Marketing', line: 'No guesswork, no drift, just campaigns that hunt results.' },
  { name: 'Content Creation', line: 'Stories that swim deeper than the scroll.' },
]

export type Expedition = {
  title: string
  summary: string
  industry?: string
  services?: string[]
  /** Path to a project image. Without one, the frame shows a generated sea-floor chart. */
  image?: string
  /** Paragraphs for the case study. "View case study" appears only when this is set. */
  caseStudy?: string[]
}

/**
 * pellagic.com has no published projects yet, so these are its three live proof
 * points. Add real projects to the top of the list and they take the large frame.
 */
export const EXPEDITIONS: Expedition[] = [
  {
    title: 'Proven at Scale',
    summary: 'Managing ₹15L/mo in spend to generate ₹1Cr+ in monthly revenue.',
  },
  {
    title: 'Results, Not Reports',
    summary: 'No vanity metrics. Just campaigns built for ROI and ruthless lead gen.',
  },
  {
    title: 'Trusted by Industry Leaders',
    summary: 'Building revenue engines for brands that can’t afford to guess.',
  },
]

export type Package = {
  id: 'coastal' | 'abyss' | 'trench' | 'custom'
  name: string
  kind: string
  price: string | null
  water: string
  /** Listed on the card when filled in. */
  deliverables: string[]
}

export const PACKAGES: Package[] = [
  { id: 'coastal', name: 'Coastal Diver', kind: 'Starter retainer', price: '₹45,000', water: 'Clear, sunlit water. The place to begin.', deliverables: [] },
  { id: 'abyss', name: 'Abyss Diver', kind: 'Growth retainer', price: '₹75,000', water: 'Past the light, where momentum builds.', deliverables: [] },
  { id: 'trench', name: 'Trench Diver', kind: 'High-depth retainer', price: '₹120,000', water: 'The deepest monthly dive we make.', deliverables: [] },
  { id: 'custom', name: 'Custom Voyage', kind: 'Bespoke engagement', price: null, water: 'Uncharted. We draw the route together.', deliverables: [] },
]
