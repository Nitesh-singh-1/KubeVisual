import { create } from "zustand";

export interface ChapterProgress {
  completed: boolean;
  exerciseCompleted: boolean;
  quizScore?: number;
  quizTotal?: number;
  quizPassed?: boolean;
}

export interface UserProgressState {
  chapters: Record<string, ChapterProgress>;
  completedMissions: string[];
  totalCommandsExecuted: number;
  beginnerMode: boolean;
  currentScenario: string;
  commandHistory: string[];

  // Actions
  markChapterCompleted: (chapterId: string) => void;
  markExerciseCompleted: (chapterId: string) => void;
  recordQuizResult: (chapterId: string, score: number, total: number) => void;
  markMissionCompleted: (missionId: string) => void;
  incrementCommandsCount: (command: string) => void;
  toggleBeginnerMode: () => void;
  setBeginnerMode: (enabled: boolean) => void;
  setCurrentScenario: (scenarioId: string) => void;
  clearHistory: () => void;
  resetProgress: () => void;
  getOverallProgressPercentage: (totalChapters: number, totalMissions: number) => number;
}

const STORAGE_KEY = "kubevisual_progress_v1";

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

  return {
    chapters: initial.chapters || {},
    completedMissions: initial.completedMissions || [],
    totalCommandsExecuted: initial.totalCommandsExecuted || 0,
    beginnerMode: initial.beginnerMode ?? true,
    currentScenario: initial.currentScenario || "empty",
    commandHistory: initial.commandHistory || [],

    markChapterCompleted: (chapterId: string) => {
      set((state) => {
        const next = {
          ...state.chapters,
          [chapterId]: {
            ...state.chapters[chapterId],
            completed: true,
          },
        };
        saveToStorage({ ...state, chapters: next });
        return { chapters: next };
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
        saveToStorage({ ...state, chapters: next });
        return { chapters: next };
      });
    },

    markMissionCompleted: (missionId: string) => {
      set((state) => {
        if (state.completedMissions.includes(missionId)) return state;
        const next = [...state.completedMissions, missionId];
        saveToStorage({ ...state, completedMissions: next });
        return { completedMissions: next };
      });
    },

    incrementCommandsCount: (command: string) => {
      set((state) => {
        const nextCount = state.totalCommandsExecuted + 1;
        const nextHistory = [command, ...state.commandHistory.filter((c) => c !== command)].slice(0, 50);
        saveToStorage({
          ...state,
          totalCommandsExecuted: nextCount,
          commandHistory: nextHistory,
        });
        return { totalCommandsExecuted: nextCount, commandHistory: nextHistory };
      });
    },

    toggleBeginnerMode: () => {
      set((state) => {
        const next = !state.beginnerMode;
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
        currentScenario: "empty",
        commandHistory: [],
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
  };
});
