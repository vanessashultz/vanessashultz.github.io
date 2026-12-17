import type { Degree } from './types'

/** Ordered oldest → newest. */
export const education: readonly Degree[] = [
  {
    id: 'speech-pathology',
    credential: 'B.S. in Speech Pathology',
    school: 'Kansas State University',
    earned: '2015-05',
    hook: 'Where I learned how people communicate.',
    keyPoints: ['Introduced me to AAC devices', 'Why I build for real people'],
  },
  {
    id: 'vocal-performance',
    credential: 'Minor in Vocal Performance',
    school: 'Kansas State University',
    earned: '2015-05',
    hook: 'A trained voice, now used on stage.',
    keyPoints: ['Years of performance training', 'Comfortable in front of a crowd'],
  },
  {
    id: 'software-engineering',
    credential: 'B.S. in Software Engineering',
    school: 'University of Central Missouri',
    earned: '2021-12',
    hook: 'Back to school to build software.',
    keyPoints: ['Interned at Oracle Cerner along the way', 'Shipping fintech the same month'],
  },
]
