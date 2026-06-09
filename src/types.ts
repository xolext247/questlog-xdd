/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PlayerStats {
  name: string;
  bio: string;
  level: number;
  xp: number;
  totalXp: number;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  priority: number; // 1-5
  isCompleted: boolean;
  createdAt: number;
  isBoss?: boolean;
}

export interface DungeonLevel {
  id: string;
  name: string; // e.g. "Pythagorean Theorem"
  quests: Quest[];
}

export interface Dungeon {
  id: string;
  name: string; // e.g. "Geometry"
  levels: DungeonLevel[];
  bossQuest?: Quest;
}

export interface World {
  id: string;
  name: string; // e.g. "Mathematics"
  dungeons: Dungeon[];
}

export interface Reward {
  id: string;
  name: string;
  probability: number; // 0-1
  xpValue: number;
  isActive?: boolean;
}

export type TimerMode = "pomodoro" | "timer" | "stopwatch";

export interface PomodoroSettings {
  focusTime: number;
  restTime: number;
  enabled: boolean;
  rewardFrequency: number; // cycles
  availableRewards: Reward[];
  // New timer modes
  mode: TimerMode;
  customTimerMinutes: number;
}

export interface GameState {
  player: PlayerStats;
  worlds: World[];
  pomodoro: PomodoroSettings;
}
