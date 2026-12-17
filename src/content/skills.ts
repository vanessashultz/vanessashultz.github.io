import type { SkillGroup } from './types'

export const skills: readonly SkillGroup[] = [
  {
    id: 'languages',
    name: 'Languages & AI',
    hook: 'The everyday toolkit.',
    skills: ['TypeScript', 'JavaScript', 'Python', 'Claude'],
  },
  {
    id: 'frontend',
    name: 'Frontend',
    hook: 'Interfaces people enjoy.',
    skills: ['React', 'Next.js', 'Vue', 'Tailwind', 'Material UI', 'Storybook'],
  },
  {
    id: 'creative',
    name: 'Creative & 3D',
    hook: 'Games, motion and worlds.',
    skills: ['Three.js', 'GSAP', 'Godot', 'Blender', 'Electron'],
  },
  {
    id: 'backend',
    name: 'Backend',
    hook: 'APIs and the systems behind them.',
    skills: ['Node.js', 'Express', 'NestJS', 'Django', 'Prisma', 'REST APIs'],
  },
  {
    id: 'data',
    name: 'Data & Cloud',
    hook: 'Where the data lives.',
    skills: ['PostgreSQL', 'MySQL', 'BigQuery', 'Airbyte', 'AWS', 'Docker'],
  },
  {
    id: 'hardware',
    name: 'Hardware',
    hook: 'When code gets a body.',
    skills: ['Arduino', 'Phidgets', 'ESP32'],
  },
  {
    id: 'workflow',
    name: 'Workflow',
    hook: 'How the work ships.',
    skills: ['Git', 'GitHub', 'GitLab', 'Cypress', 'Postman', 'Jira', 'Scrum & Agile', 'Figma'],
  },
]
