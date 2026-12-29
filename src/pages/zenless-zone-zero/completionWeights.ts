import type { ZzzTrackedAgent } from '@/types';
import {
  ZZZ_MAX_CORE_SKILL,
  ZZZ_MAX_LEVEL,
  ZZZ_WENGINE_MAX_LEVEL,
} from '@/hooks/zenless-zone-zero/agentLimits';
import { gearProgress, ladderProgress, type CompletionPart } from '@/utils/completion';
import { calculateDiscScore, hasDiscPreferences } from '@/utils/discScoring';
import { engineTerm } from '@/utils/zzzBuildScore';

/** Share earned at each skill-progress rung; the last waits on Hamster Cage Passes. */
const SKILL_SHARES = [0, 0.8, 1];

/** Zenless Zone Zero completion parts. Mindscape and W-Engine phase are duplicate ranks and never count. */
export const ZZZ_COMPLETION_PARTS: CompletionPart<ZzzTrackedAgent>[] = [
  {
    id: 'level',
    label: 'Level',
    weight: 20,
    value: (a) => ladderProgress(a.level, 1, ZZZ_MAX_LEVEL),
  },
  {
    id: 'coreSkill',
    label: 'Core Skill',
    weight: 20,
    value: (a) => ladderProgress(a.coreSkill, 0, ZZZ_MAX_CORE_SKILL),
  },
  { id: 'skills', label: 'Skills', weight: 15, value: (a) => SKILL_SHARES[a.skillProgress] },
  {
    id: 'wEngineLevel',
    label: 'W-Engine level',
    weight: 10,
    value: (a) => (a.wEngineId ? ladderProgress(a.wEngineLevel, 0, ZZZ_WENGINE_MAX_LEVEL) : 0),
  },
  {
    id: 'wEngineMatch',
    label: 'W-Engine match',
    weight: 5,
    value: engineTerm,
    target: { name: 'W-Engine', isSet: (a) => a.wEnginePreferences.length > 0 },
  },
  {
    id: 'discScore',
    label: 'Disc score',
    weight: 30,
    value: (a) => gearProgress(calculateDiscScore(a)),
    target: { name: 'Drive Disc', isSet: (a) => hasDiscPreferences(a.buildPreferences) },
  },
];
