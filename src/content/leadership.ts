import { logos } from './logos'
import type { Experience } from './types'

/** Ordered oldest → newest. */
export const leadership: readonly Experience[] = [
  {
    id: 'kcwit',
    hook: 'Teaching women to code, cocktail in hand.',
    keyPoints: [
      'Monthly hands-on coding sessions',
      'For women and non-binary beginners',
      'HTML, CSS, JS, GitHub and open source',
    ],
    kind: 'leadership',
    title: 'Presentation Director, Coding & Cocktails',
    shortTitle: 'Coding & Cocktails',
    organization: 'Kansas City Women in Technology',
    href: 'https://codingandcocktails.kcwomenintech.org/',
    logo: logos.kcwit,
    period: { start: '2022-10', end: '2025-12' },
    highlights: [
      'Hosted monthly hands-on coding sessions for women and non-binary beginners.',
      'Taught fundamental coding principles to excite people about technology and increase diversity in the field.',
    ],
    presentations: [
      {
        name: 'GitHub Profiles and the Secret Sauce',
        href: 'https://docs.google.com/presentation/d/e/2PACX-1vScc99CpE-xfOh3a_sOuFSBBu7XH_-Y-KIJRlcB3K3aOB0zU47ufo65OY4BwxJoYQ/pub?start=false&loop=false&delayms=3000',
      },
      {
        name: 'The Glass | HTML and Front-End Architecture',
        href: 'https://kansascitywomenintechnology.github.io/CodingCocktailsSlideTemplate/01-glasswork/2023-front-end-html.html#/',
      },
      {
        name: 'The Garnish | Introduction to CSS',
        href: 'https://kansascitywomenintechnology.github.io/CodingCocktailsSlideTemplate/css-series/2023-css.html#/',
      },
      {
        name: 'The Liquor | Intro to JavaScript',
        href: 'https://kansascitywomenintechnology.github.io/CodingCocktailsSlideTemplate/03-liquor/javascript.html#/',
      },
      {
        name: 'Open Source: Hacktoberfest Edition',
        href: 'https://docs.google.com/presentation/d/e/2PACX-1vSPDAqSrr_VY8zZ6KraJKnIouNtwC9vAGeG-I-_y1Ubnjthxp_QmeIz47dn2Z3NC75seuFHQ4vRguby/pub?start=false&loop=false&delayms=3000',
      },
    ],
  },
  {
    id: 'kcdc',
    hook: 'When code gets a body.',
    keyPoints: [
      'Hands-on physical computing workshop',
      '12 hardware stations: Arduino, Phidgets',
      "One of the conference's best-attended",
    ],
    kind: 'leadership',
    title: 'Presenter, “Creating the Creature: When Code Gets a Body”',
    shortTitle: 'KCDC',
    organization: 'Kansas City Developer Conference',
    href: 'https://www.kcdc.info/',
    period: { start: '2026-09', end: '2026-09', label: 'Sep 2026' },
    highlights: [
      "Presented a hands-on physical computing workshop (Arduino, Phidgets) across 12 hardware stations, one of the conference's best-attended.",
    ],
  },
]
