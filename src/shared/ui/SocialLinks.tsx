import type { ComponentType, SVGProps } from 'react'
import { profile } from '@/content'
import { GitHubIcon, LinkedInIcon, MailIcon } from './icons'

const iconFor: Record<string, ComponentType<SVGProps<SVGSVGElement>>> = {
  GitHub: GitHubIcon,
  LinkedIn: LinkedInIcon,
  Email: MailIcon,
}

export function SocialLinks({ className = '' }: { className?: string }) {
  return (
    <ul className={`flex items-center gap-2 ${className}`}>
      {profile.socials.map(({ label, href }) => {
        const Icon = iconFor[label] ?? MailIcon
        const external = !href.startsWith('mailto:')
        return (
          <li key={label}>
            <a
              href={href}
              aria-label={label}
              {...(external && { target: '_blank', rel: 'noreferrer' })}
              className="grid size-11 place-items-center rounded-full text-xl text-fg-muted transition-colors duration-300 hover:bg-white/8 hover:text-fg"
            >
              <Icon />
            </a>
          </li>
        )
      })}
    </ul>
  )
}
