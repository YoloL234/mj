import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store';
import { roomsApi, gamesApi } from '@/api';
import { Room, Game, Score } from '@/types';
import { 
  ArrowLeft, Plus, Trash2, Trophy, TrendingUp, 
  Share2, Users, Calendar, BarChart3 
} from 'lucide-react';

interface PlayerScore {
  user_id: string;
  nickname: string;
  score: number;
  win_type?: string;
}

export default function RoomDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAppStore((state) => state.user);
  
  const [room, setRoom] = useState<Room | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [members, setMembers] = useState<Array<{ user_id: string; nickname: string }>>([]);
  const [showScoreModal, setShowScoreModal] = useState(false);
  const [playerScores, setPlayerScores] = useState<PlayerScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<string>('');

  const loadRoomData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [roomData, gamesData] = await Promise.all([
        roomsApi.getById(id),
        gamesApi.getByRoom(id)
      ]);
      setRoom(roomData);
      setMembers(roomData.members || []);
      setGames(gamesData);
      
      // Initialize player scores with members if available
      if (roomData.members && roomData.members.length > 0) {
        setPlayerScores(
          roomData.members.map((m: any) => ({
            user_id: m.user_id,
            nickname: m.nickname,
            score: 0,
            win_type: undefined
          }))
        );
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoomData();
  }, [id]);

  const handleOpenScoreModal = () => {
    if (members.length === 0) {
      alert('房间还没有成员，请先邀请朋友加入');
      return;
    }
    // Reset scores
    setPlayerScores(
      members.map(m => ({
        user_id: m.user_id,
        nickname: m.nickname,
        score: 0,
        win_type: undefined
      }))
    );
    setShowScoreModal(true);
  };

  const handleScoreChange = (userId: string, score: number) => {
    setPlayerScores(prev => 
      prev.map(p => p.user_id === userId ? { ...p, score } : p)
    );
  };

  const handleWinTypeChange = (userId: string, winType: string) => {
    setPlayerScores(prev =>
      prev.map(p => p.user_id === userId ? { ...p, win_type: winType || undefined } : p)
    );
  };

  const handleSubmitScores = async () => {
    if (!id) return;
    // Calculate total score should be 0 (麻将得分总和为0)
    const totalScore = playerScores.reduce((sum, p) => sum + p.score, 0);
    if (totalScore !== 0) {
      if (!confirm(`当前得分总和为 ${totalScore}，不是0，确定要提交吗？`)) {
        return;
      }
    }
    
    try {
      await gamesApi.create(id, playerScores);
      setShowScoreModal(false);
      loadRoomData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteGame = async (gameId: string) => {
    if (confirm('确定要删除这局记录吗？')) {
      try {
        await gamesApi.delete(gameId);
        loadRoomData();
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  const handleCopyInviteCode = () => {
    if (room) {
      navigator.clipboard.writeText(room.invite_code).then(() => {
        alert(`邀请码 ${room.invite_code} 已复制到剪贴板`);
      });
    }
  };

  // Calculate totals per member
  const getMemberTotals = () => {
    const totals: Record<string, { nickname: string; total: number; wins: number; games: number }> = {};
    
    members.forEach(m => {
      totals[m.user_id] = { nickname: m.nickname, total: 0, wins: 0, games: 0 };
    });
    
    games.forEach(game => {
      if (game.scores) {
        game.scores.forEach(score => {
          if (totals[score.user_id]) {
            totals[score.user_id].total += score.score;
            totals[score.user_id].games++;
            if (score.score > 0) {
              totals[score.user_id].wins++;
            }
          }
        });
      }
    });
    
    return Object.entries(totals)
      .map(([id, data]) => ({ user_id: id, ...data }))
      .sort((a, b) => b.total - a.total);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-950 to-amber-950 flex items-center justify-center">
        <div className="text-white text-xl">加载中...</div>
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-950 to-amber-950 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-red-300 mb-4">{error || '房间不存在'}</p>
          <button onClick={() => navigate('/')} className="px-4 py-2 bg-amber-600 text-white rounded-lg">
            返回首页
          </button>
        </div>
      </div>
    );
  }

  const memberTotals = getMemberTotals();

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-950 via-red-900 to-amber-950">
      {/* Header */}
      <header className="sticky top-0 z-10 backdrop-blur-xl bg-black/20 border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate('/')}
              className="p-2 text-amber-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <ArrowLeft size={24} />
            </button>
            <div className="flex-1">
              <h1 className="text-xl font-bold text-white">{room.name}</h1>
              {room.rules && <p className="text-amber-200/70 text-sm">规则：{room.rules}</p>}
            </div>
            <button
              onClick={() => navigate(`/stats/${room.id}`)}
              className="p-2 text-amber-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              title="查看统计"
            >
              <BarChart3 size={24} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Invite Code Banner */}
        <div className="bg-gradient-to-r from-amber-600/20 to-amber-500/20 rounded-2xl p-4 border border-amber-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Share2 className="text-amber-400" size={20} />
            <div>
              <p className="text-amber-200/70 text-xs">邀请码</p>
              <code className="text-amber-400 font-mono font-bold text-xl tracking-wider">{room.invite_code}</code>
            </div>
          </div>
          <button
            onClick={handleCopyInviteCode}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium rounded-lg transition-colors"
          >
            复制
          </button>
        </div>

        {/* Members */}
        <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
          <h3 className="text-amber-200 text-sm font-medium mb-3 flex items-center gap-2">
            <Users size={16} /> 成员 ({members.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {members.map(m => (
              <span key={m.user_id} className="px-3 py-1 bg-white/10 text-white rounded-full text-sm">
                {m.nickname}
              </span>
            ))}
            {members.length === 0 && (
              <span className="text-amber-200/50 text-sm">暂无成员，分享邀请码邀请朋友</span>
            )}
          </div>
        </div>

        {/* Score Ranking */}
        {memberTotals.length > 0 && (
          <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
            <h3 className="text-amber-200 text-sm font-medium mb-4 flex items-center gap-2">
              <Trophy size={16} /> 累计排名
            </h3>
            <div className="space-y-3">
              {memberTotals.map((m, index) => (
                <div key={m.user_id} className="flex items-center gap-4">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                    index === 0 ? 'bg-amber-500 text-white' :
                    index === 1 ? 'bg-gray-400 text-white' :
                    index === 2 ? 'bg-amber-700 text-white' :
                    'bg-white/10 text-amber-200'
                  }`}>
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-medium">{m.nickname}</p>
                    <p className="text-amber-200/60 text-xs">{m.games}局 · {m.wins}胜 · 胜率{m.games > 0 ? Math.round(m.wins/m.games*100) : 0}%</p>
                  </div>
                  <div className={`text-xl font-bold ${m.total > 0 ? 'text-green-400' : m.total < 0 ? 'text-red-400' : 'text-amber-200'}`}>
                    {m.total > 0 ? '+' : ''}{m.total}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Button */}
        <button
          onClick={handleOpenScoreModal}
          className="w-full py-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold rounded-2xl shadow-lg transition-all duration-200 flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          <Plus size={20} />
          <span>录入新一局战绩</span>
        </button>

        {/* Game History */}
        <div>
          <h3 className="text-lg font-semibold text-amber-200 mb-4 flex items-center gap-2">
            <Calendar size={20} /> 历史牌局 ({games.length})
          </h3>
          
          {games.length === 0 ? (
            <div className="bg-white/5 rounded-2xl p-8 text-center border border-white/10">
              <div className="text-4xl mb-3">🎴</div>
              <p className="text-amber-200/60">还没有牌局记录，点击上方按钮开始记录吧！</p>
            </div>
          ) : (
            <div className="space-y-4">
              {games.map((game) => (
                <div key={game.id} className="bg-white/10 rounded-2xl p-4 border border-white/10">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-amber-400 font-bold">第 {game.round} 局</span>
                      <span className="text-amber-200/60 text-xs">
                        {new Date(game.started_at).toLocaleString('zh-CN')}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteGame(game.id)}
                      className="p-1 text-red-300 hover:text-red-200 hover:bg-red-500/20 rounded transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  
                  {game.scores && game.scores.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {game.scores
                        .sort((a: Score, b: Score) => a.rank! - b.rank!)
                        .map((score) => (
                          <div 
                            key={score.id} 
                            className={`flex items-center justify-between p-2 rounded-lg ${
                              score.rank === 1 ? 'bg-amber-500/20' : 'bg-white/5'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-amber-200/60 w-4">{score.rank}</span>
                              <span className="text-white text-sm">{score.nickname}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              {score.win_type && (
                                <span className="text-xs px-1.5 py-0.5 bg-white/10 text-amber-200 rounded">
                                  {score.win_type}
                                </span>
                              )}
                              <span className={`font-bold ${
                                score.score > 0 ? 'text-green-400' : 
                                score.score < 0 ? 'text-red-400' : 'text-amber-200'
                              }`}>
                                {score.score > 0 ? '+' : ''}{score.score}
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Score Entry Modal */}
      {showScoreModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-gradient-to-br from-red-900 to-red-950 rounded-3xl p-6 shadow-2xl border border-white/20 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">录入战绩</h2>
              <button onClick={() => setShowScoreModal(false)} className="text-white/60 hover:text-white text-xl">✕</button>
            </div>

            <div className="space-y-4 mb-6">
              {playerScores.map((player) => (
                <div key={player.user_id} className="bg-white/10 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-white font-medium">{player.nickname}</span>
                    <div className="flex items-center gap-2">
                      <select
                        value={player.win_type || ''}
                        onChange={(e) => handleWinTypeChange(player.user_id, e.target.value)}
                        className="px-2 py-1 bg-white/10 border border-white/20 rounded text-white text-sm"
                      >
                        <option value="" className="bg-red-900">-</option>
                        <option value="自摸" className="bg-red-900">自摸</option>
                        <option value="点炮" className="bg-red-900">点炮</option>
                        <option value="胡牌" className="bg-red-900">胡牌</option>
                      </select>
                    </div>
                  </div>
                  <input
                    type="number"
                    value={player.score}
                    onChange={(e) => handleScoreChange(player.user_id, parseInt(e.target.value) || 0)}
                    className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white text-center text-2xl font-mono focus:outline-none focus:ring-2 focus:ring-amber-400"
                    placeholder="输入得分"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between mb-4 p-3 bg-white/5 rounded-xl">
              <span className="text-amber-200/70 text-sm">得分总和</span>
              <span className={`font-bold text-lg ${
                playerScores.reduce((s, p) => s + p.score, 0) === 0 ? 'text-green-400' : 'text-amber-400'
              }`}>
                {playerScores.reduce((s, p) => s + p.score, 0)}
              </span>
            </div>

            <button
              onClick={handleSubmitScores}
              className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold rounded-xl shadow-lg transition-all duration-200"
            >
              提交战绩
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
