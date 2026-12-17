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
    'I am a software engineer who builds **clean**, **innovative** things people can touch: web apps, kiosks, games and the occasional robot.',
  story: [
    {
      id: 'origin',
      title: 'Origin',
      hook: 'From speech pathology to software.',
      keyPoints: [
        'Saw AAC devices give people a voice',
        'Switched to engineering to help at scale',
        'A fast-learning problem solver',
      ],
      paragraphs: [
        'I started in speech pathology where I was introduced to the transformative impact of **Augmentative and Alternative Communication (AAC)** devices, which enabled individuals with communication challenges to express themselves.',
        'Motivated by this experience, I transitioned to software engineering, where I could make a broader difference while leveraging my problem-solving skills. By combining my passion for helping others, ability to quickly research and learn, and desire to innovate, I found a path to create **meaningful and lasting impact** in the lives of many.',
      ],
    },
    {
      id: 'play',
      title: 'Player one',
      hook: 'A gamer at heart.',
      keyPoints: [
        'The Mass Effect series',
        'Hogwarts Legacy and It Takes Two',
        'Audiobooks on Libby',
      ],
      paragraphs: [
        'In my free time, I enjoy playing video games, such as the **Mass Effect Series**, **Hogwarts Legacy**, and **It Takes Two**. You will often find me listening to new books through Libby or learning a new skill through Skillshare.',
      ],
    },
    {
      id: 'craft',
      title: 'Maker',
      hook: 'I build tiny worlds by hand.',
      keyPoints: [
        'A DIY miniature house',
        'Crochet and Procreate art',
        'Restoring antique furniture',
      ],
      paragraphs: [
        'Crafting and DIY projects take up a large part of my time. My crafts include crocheting, digital art through Procreate, drawing, restoring antique furniture and my proudest achievement: **a DIY miniature house project**.',
      ],
    },
    {
      id: 'home',
      title: 'Home crew',
      hook: 'Three cats, two poodles, one tea.',
      keyPoints: [
        'Standard poodles Violet and Lola',
        'Daily walks around the city',
        'Always a cup of tea in hand',
      ],
      paragraphs: [
        'On video, you can find me with a cup of tea in hand surrounded by one of my three cats and two dogs. My two standard poodles, **Violet and Lola**, love joining me on daily walks around the city.',
      ],
    },
    {
      id: 'heights',
      title: 'Happy place',
      hook: 'Happiest at 12,000 feet.',
      keyPoints: ['Mountains are my favorite place', 'After the altitude sickness wears off'],
      paragraphs: [
        'My favorite place in the world is **12,000 feet above sea level** on a mountain (after the altitude sickness wears off of course).',
      ],
    },
  ],
}
