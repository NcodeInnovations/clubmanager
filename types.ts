import type { User } from '@supabase/supabase-js';

export interface Profile {
  id: string;
  username: string;
  full_name: string;
  role: 'player' | 'admin';
  avatar_url?: string;
}

export interface ClubInfo {
  id: number;
  name: string;
  created_at: string;
}

export interface Player {
  id:string;
  full_name: string;
  username: string;
  avatar_url?: string;
}

export interface Team {
  id: string;
  name: string;
  player1_id: string;
  player2_id: string;
  player1: Player; // This is a joined profile
  player2: Player; // This is a joined profile
}

export interface Tournament {
  id: string;
  name: string;
  date: string;
}

export interface Pool {
    id: string;
    name: string;
    tournament_id: string;
}

export interface PoolTeam {
    pool_id: string;
    team_id: string;
}

// This is the definitive type for a match with all its related data joined from the database.
export interface Match {
    id: string;
    tournament_id: string;
    pool_id: string;
    team1_id: string;
    team2_id: string;
    match_time: string;
    court_number: number;
    team1_score: number | null;
    team2_score: number | null;
    winner_id: string | null;
    // Joined data from the database query
    pool: Pool;
    team1: Team;
    team2: Team;
}