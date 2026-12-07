export interface LevelProgress {
  level: number;
  currentLevelFloorXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpForNextStep: number;
  xpRemaining: number;
  progressPercent: number;
}

/**
 * Нелинейная кривая уровней:
 * Ур. 1: 0 XP
 * Ур. 2: 150 XP (+150)
 * Ур. 3: 400 XP (+250)
 * Ур. 4: 750 XP (+350)
 * Ур. 5: 1200 XP (+450)
 */
export function getXpForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 50 * (safeLevel - 1) * (safeLevel + 1);
}

export function getLevelFromXp(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = Math.floor(Math.sqrt(safeXp / 50 + 1));
  while (getXpForLevel(level + 1) <= safeXp) level += 1;
  while (level > 1 && getXpForLevel(level) > safeXp) level -= 1;
  return level;
}

export function getLevelProgress(xp: number): LevelProgress {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = getLevelFromXp(safeXp);
  const currentLevelFloorXp = getXpForLevel(level);
  const nextLevelXp = getXpForLevel(level + 1);
  const xpForNextStep = nextLevelXp - currentLevelFloorXp;
  const xpIntoLevel = safeXp - currentLevelFloorXp;
  const xpRemaining = Math.max(0, nextLevelXp - safeXp);
  const progressPercent = Math.min(
    100,
    Math.round((xpIntoLevel / xpForNextStep) * 100)
  );

  return {
    level,
    currentLevelFloorXp,
    nextLevelXp,
    xpIntoLevel,
    xpForNextStep,
    xpRemaining,
    progressPercent,
  };
}

export function getRankTitle(level: number): string {
  if (level >= 10) return 'Оста (Мастер языка)';
  if (level >= 7) return 'Белгес (Знаток)';
  if (level >= 4) return 'Тикшеренеүсе (Исследователь)';
  if (level >= 2) return 'Уҡыусы (Ученик)';
  return 'Башлап өйрәнеүсе (Новичок)';
}