// Local storage fallback for when API is unavailable
// Used for local development when network is restricted

const DB_KEY = 'mj_local_db';

interface LocalDB {
  users: Array<{ id: string; nickname: string; avatar?: string; created_at?: string }>;
  rooms: Array<{ id: string; name: string; rules?: string; creator_id: string; invite_code: string; created_at?: string }>;
  room_members: Array<{ id: string; room_id: string; user_id: string; joined_at?: string }>;
  games: Array<{ id: string; room_id: string; round: number; started_at?: string; ended_at?: string }>;
  scores: Array<{ id: string; game_id: string; user_id: string; score: number; win_type?: string; rank: number }>;
}

function loadDB(): LocalDB {
  const stored = localStorage.getItem(DB_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // ignore
    }
  }
  return { users: [], rooms: [], room_members: [], games: [], scores: [] };
}

function saveDB(db: LocalDB) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

function generateInviteCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export const localStore = {
  isAvailable(): boolean {
    try {
      fetch('http://localhost:3001/api/health', { method: 'HEAD', cache: 'no-store' });
      return true;
    } catch {
      return false;
    }
  },

  // User operations
  async login(nickname: string) {
    const db = loadDB();
    let user = db.users.find(u => u.nickname === nickname);
    if (!user) {
      user = { id: generateId(), nickname, created_at: new Date().toISOString() };
      db.users.push(user);
      saveDB(db);
    }
    return user;
  },

  async getUser(id: string) {
    const db = loadDB();
    return db.users.find(u => u.id === id) || null;
  },

  async updateUser(id: string, data: { nickname?: string; avatar?: string }) {
    const db = loadDB();
    const user = db.users.find(u => u.id === id);
    if (user) {
      if (data.nickname) user.nickname = data.nickname;
      if (data.avatar) user.avatar = data.avatar;
      saveDB(db);
    }
    return user;
  },

  // Room operations
  async createRoom(name: string, creatorId: string, rules?: string) {
    const db = loadDB();
    let inviteCode = generateInviteCode();
    while (db.rooms.find(r => r.invite_code === inviteCode)) {
      inviteCode = generateInviteCode();
    }
    const room = {
      id: generateId(),
      name,
      rules,
      creator_id: creatorId,
      invite_code: inviteCode,
      created_at: new Date().toISOString()
    };
    db.rooms.push(room);
    // Add creator as member
    db.room_members.push({
      id: generateId(),
      room_id: room.id,
      user_id: creatorId,
      joined_at: new Date().toISOString()
    });
    saveDB(db);
    return room;
  },

  async getRoom(id: string) {
    const db = loadDB();
    const room = db.rooms.find(r => r.id === id);
    if (!room) return null;
    const creator = db.users.find(u => u.id === room.creator_id);
    const members = db.room_members
      .filter(m => m.room_id === id)
      .map(m => {
        const user = db.users.find(u => u.id === m.user_id);
        return { user_id: m.user_id, nickname: user?.nickname || '未知用户', avatar: user?.avatar };
      });
    return {
      ...room,
      creator: creator ? { id: creator.id, nickname: creator.nickname } : undefined,
      members,
      member_count: members.length
    };
  },

  async joinRoom(inviteCode: string, userId: string) {
    const db = loadDB();
    const room = db.rooms.find(r => r.invite_code === inviteCode);
    if (!room) throw new Error('邀请码无效');
    const existing = db.room_members.find(m => m.room_id === room.id && m.user_id === userId);
    if (!existing) {
      db.room_members.push({
        id: generateId(),
        room_id: room.id,
        user_id: userId,
        joined_at: new Date().toISOString()
      });
      saveDB(db);
    }
    return { room, member: existing || { id: generateId(), room_id: room.id, user_id: userId } };
  },

  async getUserRooms(userId: string) {
    const db = loadDB();
    const memberRoomIds = db.room_members
      .filter(m => m.user_id === userId)
      .map(m => m.room_id);
    const rooms = db.rooms.filter(r => r.creator_id === userId || memberRoomIds.includes(r.id));
    return rooms.map(room => {
      const creator = db.users.find(u => u.id === room.creator_id);
      const memberCount = db.room_members.filter(m => m.room_id === room.id).length;
      return {
        ...room,
        creator: creator ? { id: creator.id, nickname: creator.nickname } : undefined,
        member_count: memberCount
      };
    });
  },

  async deleteRoom(id: string) {
    const db = loadDB();
    db.scores = db.scores.filter(s => {
      const game = db.games.find(g => g.id === s.game_id);
      return !game || game.room_id !== id;
    });
    db.games = db.games.filter(g => g.room_id !== id);
    db.room_members = db.room_members.filter(m => m.room_id !== id);
    db.rooms = db.rooms.filter(r => r.id !== id);
    saveDB(db);
  },

  // Game operations
  async createGame(roomId: string, playerScores: Array<{ user_id: string; score: number; win_type?: string }>) {
    const db = loadDB();
    const roomGames = db.games.filter(g => g.room_id === roomId);
    const nextRound = roomGames.length + 1;
    const gameId = generateId();
    const now = new Date().toISOString();

    const game = { id: gameId, room_id: roomId, round: nextRound, started_at: now, ended_at: now };
    db.games.push(game);

    const sortedScores = [...playerScores].sort((a, b) => b.score - a.score);
    const scores = playerScores.map(ps => ({
      id: generateId(),
      game_id: gameId,
      user_id: ps.user_id,
      score: ps.score,
      win_type: ps.win_type || '',
      rank: sortedScores.findIndex(s => s.user_id === ps.user_id) + 1
    }));
    db.scores.push(...scores);
    saveDB(db);

    const enrichedScores = scores.map(s => {
      const user = db.users.find(u => u.id === s.user_id);
      return { ...s, nickname: user?.nickname || '未知' };
    });

    return { ...game, scores: enrichedScores };
  },

  async getGames(roomId: string) {
    const db = loadDB();
    const games = db.games
      .filter(g => g.room_id === roomId)
      .sort((a, b) => b.round - a.round);
    return games.map(game => {
      const scores = db.scores
        .filter(s => s.game_id === game.id)
        .map(s => {
          const user = db.users.find(u => u.id === s.user_id);
          return { ...s, nickname: user?.nickname || '未知' };
        });
      return { ...game, scores };
    });
  },

  async deleteGame(id: string) {
    const db = loadDB();
    db.scores = db.scores.filter(s => s.game_id !== id);
    db.games = db.games.filter(g => g.id !== id);
    saveDB(db);
  },

  async getStats(roomId: string, userId?: string) {
    const db = loadDB();
    const games = db.games.filter(g => g.room_id === roomId);
    if (games.length === 0) {
      return { totalGames: 0, winRate: 0, avgScore: 0, totalScore: 0, bestScore: 0, worstScore: 0, streak: 0, trendData: [] };
    }

    let scores = db.scores.filter(s => games.find(g => g.id === s.game_id));
    if (userId) scores = scores.filter(s => s.user_id === userId);

    if (scores.length === 0) {
      return { totalGames: games.length, winRate: 0, avgScore: 0, totalScore: 0, bestScore: 0, worstScore: 0, streak: 0, trendData: [] };
    }

    const totalScore = scores.reduce((sum, s) => sum + s.score, 0);
    const wins = scores.filter(s => s.score > 0).length;
    const winRate = Math.round((wins / scores.length) * 100);
    const avgScore = Math.round(totalScore / scores.length);
    const bestScore = Math.max(...scores.map(s => s.score));
    const worstScore = Math.min(...scores.map(s => s.score));

    const roundMap: Record<string, number> = {};
    games.forEach(g => { roundMap[g.id] = g.round; });

    const sortedByRound = [...scores].sort((a, b) => (roundMap[a.game_id] || 0) - (roundMap[b.game_id] || 0));
    let streak = 0;
    for (let i = sortedByRound.length - 1; i >= 0; i--) {
      if (sortedByRound[i].score > 0) streak++;
      else break;
    }

    const trendData = sortedByRound.map(s => ({
      round: roundMap[s.game_id] || 0,
      score: s.score,
      rank: s.rank
    }));

    return { totalGames: games.length, winRate, avgScore, totalScore, bestScore, worstScore, streak, trendData };
  },

  async getComparison(roomId: string) {
    const db = loadDB();
    const games = db.games.filter(g => g.room_id === roomId);
    if (games.length === 0) return [];

    const gameIds = games.map(g => g.id);
    const scores = db.scores.filter(s => gameIds.includes(s.game_id));

    const playerStats: Record<string, { user_id: string; nickname: string; totalScore: number; wins: number; gamesPlayed: number }> = {};
    for (const score of scores) {
      if (!playerStats[score.user_id]) {
        const user = db.users.find(u => u.id === score.user_id);
        playerStats[score.user_id] = { user_id: score.user_id, nickname: user?.nickname || '未知', totalScore: 0, wins: 0, gamesPlayed: 0 };
      }
      playerStats[score.user_id].totalScore += score.score;
      playerStats[score.user_id].gamesPlayed++;
      if (score.score > 0) playerStats[score.user_id].wins++;
    }

    return Object.values(playerStats).map(stats => ({
      ...stats,
      avgScore: Math.round(stats.totalScore / stats.gamesPlayed),
      winRate: Math.round((stats.wins / stats.gamesPlayed) * 100)
    })).sort((a, b) => b.totalScore - a.totalScore);
  }
};
