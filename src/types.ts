export interface BookSummary {
  title: string;
  author: string;
  tagline: string;
  category: string;
  coverColor: string;
  coverImage?: string;
  authorImage?: string;
  durationMin: number;
  overview: string;
  mainPoints: {
    title: string;
    content: string;
    icon: string;
  }[];
  focusPoints: {
    theme: string;
    insights: string;
  }[];
  authorParallels: {
    lifeEvent: string;
    bookConnection: string;
  }[];
  keyQuotes: string[];
  actionPlan: string[];
}

export interface SavedBook {
  title: string;
  author: string;
  category: string;
  summary: BookSummary;
  savedAt: string;
  notes: string;
  personalGoals: { index: number; text: string; completed: boolean }[];
  favorite: boolean;
  quizScore?: { correct: number; total: number; date: string };
  collections?: string[]; // Custom shelves/folders
  lastReadAt?: string; // Time of last interaction
}

export interface ReadingHistoryEntry {
  id: string;
  title: string;
  author: string;
  timestamp: string;
  activityType: "resumo" | "leitura-guiada" | "quiz";
}
