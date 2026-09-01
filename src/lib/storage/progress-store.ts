import { create } from "zustand";
import { soundEffects } from "../audio/sound-effects";

export interface ChapterProgress {
  completed: boolean;
  exerciseCompleted: boolean;
  quizScore?: number;
  quizTotal?: number;
  quizPassed?: boolean;
}

export interface BadgeItem {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt?: string;
}

export const ALL_BADGES: BadgeItem[] = [
  { id: "first_cmd", name: "Terminal Initiator", description: "Executed your first kubectl command", icon: "⌨️" },
  { id: "first_pod", name: "Pod Pioneer", description: "Successfully created and launched a Pod", icon: "🚀" },
  { id: "scale_master", name: "Scale Master", description: "Scaled workloads up or down dynamically", icon: "📈" },
  { id: "traffic_engineer", name: "Traffic Director", description: "Streamed packets through ClusterIP / NodePort Services", icon: "🌐" },
  { id: "kube_doctor", name: "Cluster Surgeon", description: "Diagnosed and auto-healed a broken cluster state", icon: "🩺" },
  { id: "yaml_master", name: "Declarative Alchemist", description: "Applied a custom YAML manifest to the cluster", icon: "📑" },
  { id: "probe_expert", name: "Probe Specialist", description: "Simulated Liveness & Readiness probe transitions", icon: "🔄" },
  { id: "internals_explorer", name: "Kernel Observer", description: "Traced a full request through the Control Plane & Kubelet", icon: "🔍" },
  { id: "mission_champ", name: "Chaos Survivor", description: "Completed 3 or more DevOps missions", icon: "🛡️" },
  { id: "curriculum_scholar", name: "K8s Scholar", description: "Completed 5 or more curriculum chapters", icon: "🎓" },
];

export interface LevelInfo {
  level: number;
  title: string;
  minXp: number;
  maxXp: number;
  color: string;
}

export const LEVELS: LevelInfo[] = [
  { level: 1, title: "Cluster Cadet", minXp: 0, maxXp: 250, color: "text-slate-400" },
  { level: 2, title: "Pod Pilot", minXp: 250, maxXp: 650, color: "text-sky-400" },
  { level: 3, title: "Deployment Captain", minXp: 650, maxXp: 1300, color: "text-indigo-400" },
  { level: 4, title: "Network Architect", minXp: 1300, maxXp: 2200, color: "text-purple-400" },
  { level: 5, title: "Chaos Doctor", minXp: 2200, maxXp: 3500, color: "text-amber-400" },
  { level: 6, title: "K8s Grandmaster", minXp: 3500, maxXp: 5000, color: "text-emerald-400" },
];

export interface UserProgressState {
  chapters: Record<string, ChapterProgress>;
  completedMissions: string[];
  totalCommandsExecuted: number;
  beginnerMode: boolean;
  soundEnabled: boolean;
  currentScenario: string;
  commandHistory: string[];
  xp: number;
  unlockedBadgeIds: string[];

  // Actions
  addXp: (amount: number, reason?: string) => void;
  unlockBadge: (badgeId: string) => void;
  markChapterCompleted: (chapterId: string) => void;
  markExerciseCompleted: (chapterId: string) => void;
  recordQuizResult: (chapterId: string, score: number, total: number) => void;
  markMissionCompleted: (missionId: string) => void;
  incrementCommandsCount: (command: string) => void;
  toggleBeginnerMode: () => void;
  setBeginnerMode: (enabled: boolean) => void;
  toggleSound: () => void;
  setCurrentScenario: (scenarioId: string) => void;
  clearHistory: () => void;
  resetProgress: () => void;
  getOverallProgressPercentage: (totalChapters: number, totalMissions: number) => number;
  getLevelInfo: () => { currentLevel: LevelInfo; nextLevel: LevelInfo | null; progressPercent: number };
}

const STORAGE_KEY = "kubevisual_progress_v2";

function loadFromStorage(): Partial<UserProgressState> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (err) {
    console.error("Failed to load progress from localStorage:", err);
  }
  return {};
}

function saveToStorage(state: Partial<UserProgressState>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error("Failed to save progress to localStorage:", err);
  }
}

export const useProgressStore = create<UserProgressState>((set, get) => {
  const initial = loadFromStorage();
  const initialSound = initial.soundEnabled ?? true;
  soundEffects.setMuted(!initialSound);

  return {
    chapters: initial.chapters || {},
    completedMissions: initial.completedMissions || [],
    totalCommandsExecuted: initial.totalCommandsExecuted || 0,
    beginnerMode: initial.beginnerMode ?? true,
    soundEnabled: initialSound,
    currentScenario: initial.currentScenario || "empty",
    commandHistory: initial.commandHistory || [],
    xp: initial.xp || 50, // Starter bonus
    unlockedBadgeIds: initial.unlockedBadgeIds || [],

    addXp: (amount: number) => {
      set((state) => {
        const oldXp = state.xp;
        const newXp = oldXp + amount;

        // Check if level changed
        const oldLevel = LEVELS.findIndex((l) => oldXp >= l.minXp && oldXp < l.maxXp);
        const newLevel = LEVELS.findIndex((l) => newXp >= l.minXp && (l.maxXp === 5000 || newXp < l.maxXp));

        if (newLevel > oldLevel && newLevel !== -1) {
          soundEffects.playLevelUp();
        }

        const next = { xp: newXp };
        saveToStorage({ ...state, ...next });
        return next;
      });
    },

    unlockBadge: (badgeId: string) => {
      set((state) => {
        if (state.unlockedBadgeIds.includes(badgeId)) return state;
        const nextBadges = [...state.unlockedBadgeIds, badgeId];
        soundEffects.playLevelUp();
        const next = { unlockedBadgeIds: nextBadges, xp: state.xp + 100 };
        saveToStorage({ ...state, ...next });
        return next;
      });
    },

    toggleSound: () => {
      set((state) => {
        const next = !state.soundEnabled;
        soundEffects.setMuted(!next);
        if (next) soundEffects.playClick();
        saveToStorage({ ...state, soundEnabled: next });
        return { soundEnabled: next };
      });
    },

    markChapterCompleted: (chapterId: string) => {
      set((state) => {
        const nextChapters = {
          ...state.chapters,
          [chapterId]: {
            ...state.chapters[chapterId],
            completed: true,
          },
        };
        const completedCount = Object.values(nextChapters).filter((c) => c.completed).length;
        const badges = [...state.unlockedBadgeIds];
        if (completedCount >= 5 && !badges.includes("curriculum_scholar")) {
          badges.push("curriculum_scholar");
        }

        const next = { chapters: nextChapters, xp: state.xp + 75, unlockedBadgeIds: badges };
        saveToStorage({ ...state, ...next });
        soundEffects.playSuccess();
        return next;
      });
    },

    markExerciseCompleted: (chapterId: string) => {
      set((state) => {
        const next = {
          ...state.chapters,
          [chapterId]: {
            ...state.chapters[chapterId],
            exerciseCompleted: true,
            completed: true,
          },
        };
        saveToStorage({ ...state, chapters: next });
        soundEffects.playSuccess();
        return { chapters: next };
      });
    },

    recordQuizResult: (chapterId: string, score: number, total: number) => {
      const percentage = (score / total) * 100;
      const passed = percentage >= 80;
      set((state) => {
        const next = {
          ...state.chapters,
          [chapterId]: {
            ...state.chapters[chapterId],
            quizScore: score,
            quizTotal: total,
            quizPassed: passed,
            completed: passed ? true : state.chapters[chapterId]?.completed,
          },
        };
        if (passed) {
          soundEffects.playSuccess();
        }
        saveToStorage({ ...state, chapters: next });
        return { chapters: next };
      });
    },

    markMissionCompleted: (missionId: string) => {
      set((state) => {
        if (state.completedMissions.includes(missionId)) return state;
        const nextMissions = [...state.completedMissions, missionId];
        const badges = [...state.unlockedBadgeIds];
        if (nextMissions.length >= 3 && !badges.includes("mission_champ")) {
          badges.push("mission_champ");
        }
        soundEffects.playSuccess();
        const next = { completedMissions: nextMissions, xp: state.xp + 150, unlockedBadgeIds: badges };
        saveToStorage({ ...state, ...next });
        return next;
      });
    },

    incrementCommandsCount: (command: string) => {
      set((state) => {
        const nextCount = state.totalCommandsExecuted + 1;
        const nextHistory = [command, ...state.commandHistory.filter((c) => c !== command)].slice(0, 50);
        const badges = [...state.unlockedBadgeIds];

        if (nextCount >= 1 && !badges.includes("first_cmd")) {
          badges.push("first_cmd");
        }

        const clean = command.toLowerCase();
        if ((clean.includes("run") || clean.includes("create")) && clean.includes("nginx") && !badges.includes("first_pod")) {
          badges.push("first_pod");
        }
        if (clean.includes("scale") && !badges.includes("scale_master")) {
          badges.push("scale_master");
        }
        if (clean.includes("apply") && !badges.includes("yaml_master")) {
          badges.push("yaml_master");
        }

        const next = {
          totalCommandsExecuted: nextCount,
          commandHistory: nextHistory,
          xp: state.xp + 15,
          unlockedBadgeIds: badges,
        };

        saveToStorage({ ...state, ...next });
        return next;
      });
    },

    toggleBeginnerMode: () => {
      set((state) => {
        const next = !state.beginnerMode;
        soundEffects.playClick();
        saveToStorage({ ...state, beginnerMode: next });
        return { beginnerMode: next };
      });
    },

    setBeginnerMode: (enabled: boolean) => {
      set((state) => {
        saveToStorage({ ...state, beginnerMode: enabled });
        return { beginnerMode: enabled };
      });
    },

    setCurrentScenario: (scenarioId: string) => {
      set((state) => {
        saveToStorage({ ...state, currentScenario: scenarioId });
        return { currentScenario: scenarioId };
      });
    },

    clearHistory: () => {
      set((state) => {
        saveToStorage({ ...state, commandHistory: [] });
        return { commandHistory: [] };
      });
    },

    resetProgress: () => {
      const reset = {
        chapters: {},
        completedMissions: [],
        totalCommandsExecuted: 0,
        beginnerMode: true,
        soundEnabled: true,
        currentScenario: "empty",
        commandHistory: [],
        xp: 50,
        unlockedBadgeIds: [],
      };
      saveToStorage(reset);
      set(reset);
    },

    getOverallProgressPercentage: (totalChapters: number, totalMissions: number) => {
      const state = get();
      const completedChaptersCount = Object.values(state.chapters).filter((c) => c.completed).length;
      const completedMissionsCount = state.completedMissions.length;
      const totalUnits = totalChapters + totalMissions;
      if (totalUnits === 0) return 0;
      const percentage = Math.round(((completedChaptersCount + completedMissionsCount) / totalUnits) * 100);
      return Math.min(100, percentage);
    },

    getLevelInfo: () => {
      const { xp } = get();
      let currentLevel = LEVELS[0];
      let nextLevel: LevelInfo | null = LEVELS[1];

      for (let i = 0; i < LEVELS.length; i++) {
        if (xp >= LEVELS[i].minXp && (i === LEVELS.length - 1 || xp < LEVELS[i].maxXp)) {
          currentLevel = LEVELS[i];
          nextLevel = i + 1 < LEVELS.length ? LEVELS[i + 1] : null;
          break;
        }
      }

      const range = currentLevel.maxXp - currentLevel.minXp;
      const progress = Math.min(100, Math.max(0, Math.round(((xp - currentLevel.minXp) / range) * 100)));

      return {
        currentLevel,
        nextLevel,
        progressPercent: progress,
      };
    },
  };
});
