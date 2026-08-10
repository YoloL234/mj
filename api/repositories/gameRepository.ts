import { supabase } from '../db/supabase.js';

export interface CreateGameInput {
  room_id: string;
  playerScores: Array<{
    user_id: string;
    score: number;
    win_type?: string;
  }>;
}

export const gameRepository = {
  async findByRoom(roomId: string): Promise<any[]> {
    // 获取所有牌局
    const { data: games, error } = await supabase
      .from('games')
      .select('*')
      .eq('room_id', roomId)
      .order('round', { ascending: false });
    
    if (error || !games) return [];
    
    // 获取所有分数
    const gameIds = games.map(g => g.id);
    if (gameIds.length === 0) return [];
    
    const { data: scores } = await supabase
      .from('scores')
      .select(`
        *,
        user:users!scores_user_id_fkey(nickname)
      `)
      .in('game_id', gameIds);
    
    const scoresByGame: Record<string, any[]> = {};
    (scores || []).forEach(s => {
      if (!scoresByGame[s.game_id]) scoresByGame[s.game_id] = [];
      scoresByGame[s.game_id].push({
        ...s,
        nickname: s.user?.nickname || '未知'
      });
    });
    
    return games.map(game => ({
      ...game,
      scores: scoresByGame[game.id] || []
    }));
  },

  async create(input: CreateGameInput): Promise<{ game: any; scores: any[] }> {
    // 获取当前房间牌局数
    const { count } = await supabase
      .from('games')
      .select('*', { count: 'exact', head: true })
      .eq('room_id', input.room_id);
    
    const nextRound = (count || 0) + 1;
    const gameId = crypto.randomUUID();
    const now = new Date().toISOString();
    
    const { data: game, error: gameError } = await supabase
      .from('games')
      .insert({
        id: gameId,
        room_id: input.room_id,
        round: nextRound,
        started_at: now,
        ended_at: now
      })
      .select()
      .single();
    
    if (gameError) throw new Error(gameError.message);
    
    // 计算排名
    const sortedScores = [...input.playerScores].sort((a, b) => b.score - a.score);
    
    // 插入分数
    const scoreRecords = input.playerScores.map(ps => {
      const rank = sortedScores.findIndex(s => s.user_id === ps.user_id) + 1;
      return {
        id: crypto.randomUUID(),
        game_id: gameId,
        user_id: ps.user_id,
        score: ps.score,
        win_type: ps.win_type || null,
        rank
      };
    });
    
    const { data: insertedScores, error: scoreError } = await supabase
      .from('scores')
      .insert(scoreRecords)
      .select(`
        *,
        user:users!scores_user_id_fkey(nickname)
      `);
    
    if (scoreError) throw new Error(scoreError.message);
    
    const enrichedScores = (insertedScores || []).map(s => ({
      ...s,
      nickname: s.user?.nickname || '未知'
    }));
    
    return { game, scores: enrichedScores };
  },

  async delete(id: string): Promise<boolean> {
    // 先删除分数
    await supabase.from('scores').delete().eq('game_id', id);
    const { error } = await supabase.from('games').delete().eq('id', id);
    return !error;
  },

  async getRoomStats(roomId: string, userId?: string) {
    const { data: games } = await supabase
      .from('games')
      .select('id, round')
      .eq('room_id', roomId);
    
    if (!games || games.length === 0) {
      return {
        totalGames: 0,
        winRate: 0,
        avgScore: 0,
        totalScore: 0,
        bestScore: 0,
        worstScore: 0,
        streak: 0,
        trendData: []
      };
    }
    
    const gameIds = games.map(g => g.id);
    
    let scoreQuery = supabase
      .from('scores')
      .select('score, rank, game_id')
      .in('game_id', gameIds);
    
    if (userId) {
      scoreQuery = scoreQuery.eq('user_id', userId);
    }
    
    const { data: scores } = await scoreQuery;
    
    if (!scores || scores.length === 0) {
      return {
        totalGames: games.length,
        winRate: 0,
        avgScore: 0,
        totalScore: 0,
        bestScore: 0,
        worstScore: 0,
        streak: 0,
        trendData: []
      };
    }
    
    // 创建 game_id -> round 的映射
    const roundMap: Record<string, number> = {};
    games.forEach(g => { roundMap[g.id] = g.round; });
    
    const totalScore = scores.reduce((sum, s) => sum + s.score, 0);
    const wins = scores.filter(s => s.score > 0).length;
    const winRate = Math.round((wins / scores.length) * 100);
    const avgScore = Math.round(totalScore / scores.length);
    const bestScore = Math.max(...scores.map(s => s.score));
    const worstScore = Math.min(...scores.map(s => s.score));
    
    // 按轮次排序计算连胜
    const sortedByRound = [...scores].sort((a, b) => 
      (roundMap[a.game_id] || 0) - (roundMap[b.game_id] || 0)
    );
    
    let streak = 0;
    for (let i = sortedByRound.length - 1; i >= 0; i--) {
      if (sortedByRound[i].score > 0) {
        streak++;
      } else {
        break;
      }
    }
    
    const trendData = sortedByRound.map(s => ({
      round: roundMap[s.game_id] || 0,
      score: s.score,
      rank: s.rank
    }));
    
    return {
      totalGames: games.length,
      winRate,
      avgScore,
      totalScore,
      bestScore,
      worstScore,
      streak,
      trendData
    };
  },

  async getPlayerComparison(roomId: string) {
    const { data: games } = await supabase
      .from('games')
      .select('id')
      .eq('room_id', roomId);
    
    if (!games || games.length === 0) return [];
    
    const gameIds = games.map(g => g.id);
    
    const { data: scores } = await supabase
      .from('scores')
      .select(`
        score,
        user_id,
        user:users!scores_user_id_fkey(nickname)
      `)
      .in('game_id', gameIds);
    
    if (!scores || scores.length === 0) return [];
    
    const playerStats: Record<string, {
      user_id: string;
      nickname: string;
      totalScore: number;
      avgScore: number;
      wins: number;
      winRate: number;
      gamesPlayed: number;
    }> = {};
    
    for (const score of scores) {
      if (!playerStats[score.user_id]) {
        playerStats[score.user_id] = {
          user_id: score.user_id,
          nickname: (score.user as any)?.nickname || '未知',
          totalScore: 0,
          avgScore: 0,
          wins: 0,
          winRate: 0,
          gamesPlayed: 0
        };
      }
      playerStats[score.user_id].totalScore += score.score;
      playerStats[score.user_id].gamesPlayed++;
      if (score.score > 0) {
        playerStats[score.user_id].wins++;
      }
    }
    
    const result = Object.values(playerStats).map(stats => {
      stats.avgScore = Math.round(stats.totalScore / stats.gamesPlayed);
      stats.winRate = Math.round((stats.wins / stats.gamesPlayed) * 100);
      return stats;
    });
    
    return result.sort((a, b) => b.totalScore - a.totalScore);
  }
};
