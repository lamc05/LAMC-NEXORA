import {
  BrainCircuit,
  Code2,
  Lightbulb,
  Orbit,
  Rocket,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

export type ModuleKey = 'nexora' | 'aiverse' | 'buildverse' | 'minds' | 'showcase' | 'orbit';

export interface ModuleDef {
  key: ModuleKey;
  name: string;
  href: string;
  tagline: string;
  description: string;
  icon: LucideIcon;
  /** Tailwind classes for the module's accent gradient. */
  gradient: string;
  /** Soft glow color used on cards. */
  glow: string;
  chip: string;
}

export const MODULES: ModuleDef[] = [
  {
    key: 'nexora',
    name: 'NEXORA',
    href: '/nexora',
    tagline: 'Creator social ecosystem',
    description: 'Share updates, grow a following and build communities with other creators.',
    icon: Sparkles,
    gradient: 'from-violet-500 via-fuchsia-500 to-pink-500',
    glow: 'group-hover:shadow-[0_0_50px_-12px_rgba(217,70,239,0.55)]',
    chip: 'bg-fuchsia-500/10 text-fuchsia-200 border-fuchsia-400/20',
  },
  {
    key: 'aiverse',
    name: 'AIVERSE',
    href: '/aiverse',
    tagline: 'AI tools and agents',
    description: 'Create AI agents, chat with an intelligent assistant and turn ideas into output.',
    icon: BrainCircuit,
    gradient: 'from-cyan-400 via-sky-500 to-blue-600',
    glow: 'group-hover:shadow-[0_0_50px_-12px_rgba(34,211,238,0.55)]',
    chip: 'bg-cyan-500/10 text-cyan-200 border-cyan-400/20',
  },
  {
    key: 'buildverse',
    name: 'BUILDVERSE',
    href: '/buildverse',
    tagline: 'Developer workspace',
    description: 'Create coding projects, share repositories and collaborate with your team.',
    icon: Code2,
    gradient: 'from-emerald-400 via-teal-500 to-cyan-500',
    glow: 'group-hover:shadow-[0_0_50px_-12px_rgba(16,185,129,0.5)]',
    chip: 'bg-emerald-500/10 text-emerald-200 border-emerald-400/20',
  },
  {
    key: 'minds',
    name: 'MINDS',
    href: '/minds',
    tagline: 'Ideas and knowledge',
    description: 'Start discussions, ask questions, share resources and learn together.',
    icon: Lightbulb,
    gradient: 'from-amber-400 via-orange-500 to-rose-500',
    glow: 'group-hover:shadow-[0_0_50px_-12px_rgba(245,158,11,0.5)]',
    chip: 'bg-amber-500/10 text-amber-200 border-amber-400/20',
  },
  {
    key: 'showcase',
    name: 'SHOWCASE',
    href: '/showcase',
    tagline: 'Portfolios and discovery',
    description: 'Publish projects to your portfolio and get discovered by the community.',
    icon: Rocket,
    gradient: 'from-rose-500 via-pink-500 to-purple-600',
    glow: 'group-hover:shadow-[0_0_50px_-12px_rgba(244,63,94,0.5)]',
    chip: 'bg-rose-500/10 text-rose-200 border-rose-400/20',
  },
  {
    key: 'orbit',
    name: 'ORBIT',
    href: '/orbit',
    tagline: 'Teams, tasks, productivity',
    description: 'Organise teams, plan tasks on a board and keep projects moving.',
    icon: Orbit,
    gradient: 'from-indigo-400 via-blue-500 to-violet-600',
    glow: 'group-hover:shadow-[0_0_50px_-12px_rgba(99,102,241,0.55)]',
    chip: 'bg-indigo-500/10 text-indigo-200 border-indigo-400/20',
  },
];

export function getModule(key: ModuleKey): ModuleDef {
  const found = MODULES.find((m) => m.key === key);
  if (!found) throw new Error(`Unknown module: ${key}`);
  return found;
}
