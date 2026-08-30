import { ClusterState } from "@/lib/kubernetes/types";

export interface CommandExample {
  command: string;
  description: string;
  sampleOutput?: string;
  explanation?: string;
}

export interface LessonSection {
  title: string;
  content: string;
  diagram?: string; // mermaid or ascii representation
  realK8sComparison?: string; // explicitly explains real cluster vs simulation
}

export interface ExerciseHint {
  hint: string;
}

export interface GuidedExercise {
  id: string;
  title: string;
  description: string;
  initialScenario?: string;
  task: string;
  hints: ExerciseHint[];
  solutionCommand: string;
  solutionExplanation: string;
  validate: (state: ClusterState) => boolean;
  successMessage: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: "easy" | "medium" | "tricky";
  conceptTag: string;
}

export interface Chapter {
  id: string;
  number: number;
  title: string;
  shortDescription: string;
  estimatedMinutes: number;
  badge: string;
  objectives: string[];
  sections: LessonSection[];
  commands: CommandExample[];
  exercise: GuidedExercise;
  quiz: QuizQuestion[];
}
