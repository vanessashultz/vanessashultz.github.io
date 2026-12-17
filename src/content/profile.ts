import type { Profile } from './types'

export const profile: Profile = {
  name: 'Vanessa Shultz',
  shortName: 'Nessa',
  role: 'Senior Full Stack Software Engineer',
  tagline: 'Innovator, creator, leader and world student.',
  email: 'vanessa.shultz1@gmail.com',
  socials: [
    { label: 'GitHub', href: 'https://github.com/vanessashultz' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/vanessa-shultz' },
    { label: 'Email', href: 'mailto:vanessa.shultz1@gmail.com' },
  ],
  intro:
    'I’m a full stack software engineer who turns messy problems into **clean, dependable** software, built for the people who use it.',
  story: [
    {
      id: 'origin',
      title: 'Origin',
      hook: 'From speech pathology to software.',
      keyPoints: [
        'Saw AAC devices give people a voice',
        'Switched to engineering to help at scale',
        'Still building for real people',
      ],
      paragraphs: [
        'I started out in speech pathology, where I watched **Augmentative and Alternative Communication (AAC)** devices give people a voice. It showed me how impactful the right technology can be.',
        'I moved into software to make that kind of difference for more people at once. A lot carried over: listening closely, breaking a hard problem into small steps, and learning whatever the job needs, fast.',
      ],
    },
    {
      id: 'play',
      title: 'Off duty',
      hook: 'Sci-fi fan, cozy gamer.',
      keyPoints: [
        'Watching Star Trek: The Next Generation',
        'Playing Mass Effect',
        'Farming in Stardew Valley',
      ],
      paragraphs: [
        '**Star Trek: The Next Generation** and **Mass Effect** are the reason this portfolio is a voyage between planets. When I want something slower, I’m back on my farm in **Stardew Valley**.',
      ],
    },
    {
      id: 'craft',
      title: 'Maker',
      hook: 'Crochet hooks and LEGO bricks.',
      keyPoints: [
        'Crochet and LEGO',
        'Souvenirs from LEGOLAND New York',
        'More LEGO kits than my carry-on could hold',
      ],
      paragraphs: [
        'Crafting is how I unwind, whether that’s crochet, LEGO or whatever I can build with my hands. Every trip to install the **LEGO Ferrari experience at LEGOLAND New York** ended the same way: me buying more LEGO kits than my carry-on could hold.',
      ],
    },
    {
      id: 'tinker',
      title: 'Tinkerer',
      hook: 'Code that leaves the screen.',
      keyPoints: [
        'Cakes that move',
        'Little toys with a brain inside',
        'Taught it at Kansas City Developer Conference',
      ],
      paragraphs: [
        'Some of my favorite projects always want to leave the confines of the screen. I’ve hidden **microcontrollers** inside cakes that move and little toys that come to life, and I loved it enough to teach it: at the **Kansas City Developer Conference** I ran a hands-on workshop where developers built their own across 12 hardware stations.',
      ],
    },
    {
      id: 'home',
      title: 'Home crew',
      hook: 'Three cats, two poodles, one matcha.',
      figures: [
        { value: '3', label: 'cats' },
        { value: '2', label: 'poodles' },
        { value: '1', label: 'matcha, always' },
      ],
      keyPoints: [
        'Standard poodles Violet and Lola',
        'Daily walks around the city',
        'Always a matcha in hand',
      ],
      paragraphs: [
        'On a video call you’ll usually catch a matcha in my hand and at least one of my **three cats** wandering past, tail-first into the camera. And my standard poodles, **Violet and Lola**, keep me honest about stepping away from the keyboard: no bug is more urgent than their afternoon walk.',
      ],
    },
  ],
}
