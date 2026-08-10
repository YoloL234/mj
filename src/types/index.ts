export interface User {
  id: string;
  nickname: string;
  avatar?: string;
  created_at?: string;
}

export interface Room {
  id: string;
  name: string;
  rules?: string;
  creator_id: string;
  invite_code: string;
  created_at: string;
  creator?: { id: string; nickname: string };
  members?: Array<{ user_id: string; nickname: string; avatar?: string }>;
  member_count?: number;
}

export interface Game {
  id: string;
  room_id: string;
  round: number;
  started_at: string;
  ended_at?: string;
  scores?: Score[];
}

export interface Score {
  id: string;
  game_id: string;
  user_id: string;
  score: number;
  win_type?: string;
  rank?: number;
  nickname?: string;
}

export interface CreateRoomInput {
  name: string;
  creator_id: string;
  rules?: string;
}

export interface CreateGameInput {
  room_id: string;
  playerScores: Array<{
    user_id: string;
    score: number;
    win_type?: string;
  }>;
}

export interface StatsData {
  totalGames: number;
  winRate: number;
  avgScore: number;
  totalScore: number;
  bestScore: number;
  worstScore: number;
  streak: number;
  trendData: Array<{ round: number; score: number; rank?: number }>;
}

export interface PlayerComparison {
  user_id: string;
  nickname: string;
  totalScore: number;
  avgScore: number;
  wins: number;
  winRate: number;
  gamesPlayed: number;
}
