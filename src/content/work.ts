import { logos } from './logos'
import type { Experience } from './types'

/** Ordered oldest → newest; this is also the order of the game's flight path. */
export const work: readonly Experience[] = [
  {
    id: 'freelance',
    hook: 'Custom websites for small businesses.',
    keyPoints: [
      'End to end: concept to deploy',
      'React, JavaScript and Node',
      'UI/UX and performance tuning',
    ],
    kind: 'work',
    title: 'Software Engineer',
    organization: 'Freelance',
    href: 'https://simplynessa.dev/',
    logo: logos.freelance,
    period: { start: '2020-01', end: null },
    highlights: [
      'Design and develop custom websites for individuals and small businesses, tailoring solutions to client needs.',
      'Build responsive, user-friendly web applications using React, JavaScript, Node, and other necessary technologies for the application.',
      'Collaborate with clients to define project requirements, improve UI/UX, and optimize site performance.',
      'Managed end-to-end development, from concept and design to deployment and maintenance.',
    ],
  },
  {
    id: 'cerner',
    hook: 'A hackathon runner-up as an intern.',
    keyPoints: [
      'Risk data for 53 health systems',
      '+10% unit test coverage',
      'ShipIt: 2nd place intern, runner-up overall',
    ],
    kind: 'work',
    title: 'Software Engineer Intern',
    organization: 'Oracle Cerner',
    href: 'https://www.oracle.com/health/',
    logo: logos.cerner,
    period: { start: '2021-05', end: '2021-08' },
    highlights: [
      'Enhanced analytics applications by migrating supplemental medical risk data into multiple data warehouses used by 53 health systems.',
      "Validated new and existing code, which increased the project's unit testing coverage by 10%.",
    ],
    awards: [
      {
        name: 'ShipIt Coding Competition: Intern 2nd Place and Company-wide Runner-up',
        description:
          'for a chatbot project, a witty chatbot with company-specific terms and resources to assist incoming company employees to optimize new employee adjustment times.',
      },
    ],
  },
  {
    id: 'c2fo',
    hook: 'Card features that drove $2.8MM in a month.',
    keyPoints: [
      'Greenfield full-stack card product',
      '+10% issued cards via onboarding',
      '2023 Fintech Breakthrough Award',
    ],
    kind: 'work',
    title: 'Software Engineer',
    organization: 'C2FO',
    href: 'https://c2fo.com/',
    logo: logos.c2fo,
    period: { start: '2021-12', end: '2023-12' },
    highlights: [
      'Delivered a full-stack greenfield product for a physical card in a distributed system that increased cash flow for suppliers by allowing refunds for previously discounted invoices.',
      'Developed the frontend that allowed for the onboarding of supplemental card users, resulting in a 10% increase in issued cards and enabling the addition of new card users over time.',
      'Implemented backend API functionality with an app to enable the internal ops team to initiate resubmissions of errored onboarding submissions of users, ensuring uninterrupted onboarding.',
      'Designed and implemented the frontend for an initiative that allowed suppliers to receive faster funding onto their card, generating an additional $2.8MM of spend in a month.',
      'Led Knowledge Transfers and mentored team members on utilizing new technologies, enhancing analytic metric visibility.',
    ],
    awards: [
      {
        name: '2023 “Outta-the-Park”',
        description:
          'for rebranding the frontend design in the CashFlow+ application, increasing modularity and reusable components across multiple platforms.',
      },
      {
        name: '2023 Fintech Breakthrough Award for B2B Payments Innovation',
        description:
          'awarded to the team for the work on improving cash flow to suppliers with the CashFlow+ product.',
      },
    ],
  },
  {
    id: 'tallgrass',
    hook: 'Made a freight CRM up to 50% faster.',
    keyPoints: [
      'Full-stack refactor: UI, API, database',
      'Role-based access for agent companies',
      'Faster feature delivery',
    ],
    kind: 'work',
    title: 'Software Engineer',
    organization: 'Tallgrass Freight Co',
    href: 'https://tallgrassfreight.com/',
    logo: logos.tallgrass,
    period: { start: '2024-01', end: '2025-03' },
    highlights: [
      'Built role-based access controls so agent companies could manage permissions.',
      'Refactored the frontend, backend, and database, improving CRM performance by up to 50% and speeding feature delivery.',
      'Refined the CRM to meet the evolving needs of a freight brokerage, streamlining workflows and improving operational efficiency.',
    ],
  },
  {
    id: 'dimensional',
    hook: 'Kiosks and games used by thousands daily.',
    keyPoints: [
      'LEGOLAND, Ferrari NY, Wyoming Capitol',
      'Custom Django CMS for every client',
      'Claude skills: CMS setup 2 days → 1 hour',
    ],
    kind: 'work',
    title: 'Senior Full Stack Software Engineer',
    organization: 'Dimensional Innovations',
    href: 'https://dimin.com/',
    logo: logos.di,
    period: { start: '2025-03', end: '2026-12' },
    highlights: [
      "Designed and built kiosks, multiplayer games, mobile apps, and AI camera-recognition apps used by thousands daily for clients such as LEGOLAND, Ferrari New York, the Wyoming State Capitol, and Nemours Children's Health.",
      'Architected custom Django CMS platforms tailored to each client, with REST APIs delivering content and media to their interactive apps so clients update them without code changes.',
      'Added usage analytics so clients could track daily engagement and guide content decisions.',
      'Built AI-assisted developer tooling, including custom Claude Code skills that cut new Django CMS setup from two days to one hour.',
    ],
  },
]
