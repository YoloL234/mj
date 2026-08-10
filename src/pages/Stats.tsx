import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store';
import { gamesApi } from '@/api';
import { StatsData, PlayerComparison } from '@/types';
import { 
  ArrowLeft, TrendingUp, Trophy, Target, 
  BarChart3, Award, Calendar, User
} from 'lucide-react';

export default function Stats() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAppStore((state) => state.user);
  
  const [roomStats, setRoomStats] = useState<StatsData | null>(null);
  const [myStats, setMyStats] = useState<StatsData | null>(null);
  const [comparison, setComparison] = useState<PlayerComparison[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const loadStats = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [roomData, comparisonData] = await Promise.all([
        gamesApi.getStats(id),
        gamesApi.getComparison(id)
      ]);
      setRoomStats(roomData);
      setComparison(comparisonData);
      
      if (user) {
        const myData = await gamesApi.getStats(id, user.id);
        setMyStats(myData);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadPlayerStats = async (userId: string | null) => {
    if (!id) return;
    setSelectedUserId(userId);
    try {
      const data = userId ? await gamesApi.getStats(id, userId) : await gamesApi.getStats(id);
      setMyStats(data);
    } catch (err: any) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadStats();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-950 to-amber-950 flex items-center justify-center">
        <div className="text-white text-xl">加载中...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-950 to-amber-950 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-red-300 mb-4">{error}</p>
          <button onClick={() => navigate('/')} className="px-4 py-2 bg-amber-600 text-white rounded-lg">
            返回首页
          </button>
        </div>
      </div>
    );
  }

  const currentStats = selectedUserId ? myStats : roomStats;

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-950 via-red-900 to-amber-950">
      {/* Header */}
      <header className="sticky top-0 z-10 backdrop-blur-xl bg-black/20 border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 text-amber-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <ArrowLeft size={24} />
          </button>
          <div>
            <h1 className="text-xl font-bold text-white">统计分析</h1>
            <p className="text-amber-200/70 text-sm">查看详细数据</p>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Player Filter */}
        {comparison.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-2">
            <button
              onClick={() => loadPlayerStats(null)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                !selectedUserId ? 'bg-amber-500 text-white' : 'bg-white/10 text-amber-200 hover:bg-white/20'
              }`}
            >
              全部统计
            </button>
            {comparison.map(p => (
              <button
                key={p.user_id}
                onClick={() => loadPlayerStats(p.user_id)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  selectedUserId === p.user_id ? 'bg-amber-500 text-white' : 'bg-white/10 text-amber-200 hover:bg-white/20'
                }`}
              >
                {p.nickname}
              </button>
            ))}
          </div>
        )}

        {currentStats && (
          <>
            {/* Main Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                icon={<Calendar size={20} />}
                label="总场次"
                value={currentStats.totalGames.toString()}
                color="blue"
              />
              <StatCard
                icon={<Trophy size={20} />}
                label="胜率"
                value={`${currentStats.winRate}%`}
                color="green"
              />
              <StatCard
                icon={<TrendingUp size={20} />}
                label="平均分"
                value={currentStats.avgScore.toString()}
                color="amber"
              />
              <StatCard
                icon={<Target size={20} />}
                label="连胜"
                value={currentStats.streak.toString()}
                color="purple"
              />
            </div>

            {/* Score Range */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
                <p className="text-amber-200/70 text-sm mb-1">最高分</p>
                <p className="text-green-400 text-2xl font-bold">+{currentStats.bestScore}</p>
              </div>
              <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
                <p className="text-amber-200/70 text-sm mb-1">最低分</p>
                <p className="text-red-400 text-2xl font-bold">{currentStats.worstScore}</p>
              </div>
            </div>

            {/* Trend Chart */}
            {currentStats.trendData.length > 0 && (
              <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
                <h3 className="text-amber-200 font-medium mb-4 flex items-center gap-2">
                  <BarChart3 size={18} /> 得分趋势
                </h3>
                <div className="relative h-48">
                  <TrendChart data={currentStats.trendData} />
                </div>
              </div>
            )}

            {/* Player Comparison */}
            {comparison.length > 0 && (
              <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
                <h3 className="text-amber-200 font-medium mb-4 flex items-center gap-2">
                  <Award size={18} /> 玩家对比
                </h3>
                <div className="space-y-3">
                  {comparison.map((p, index) => (
                    <div key={p.user_id} className="bg-white/5 rounded-xl p-3">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                            index === 0 ? 'bg-amber-500 text-white' :
                            index === 1 ? 'bg-gray-400 text-white' :
                            index === 2 ? 'bg-amber-700 text-white' :
                            'bg-white/10 text-amber-200'
                          }`}>
                            {index + 1}
                          </span>
                          <span className="text-white font-medium">{p.nickname}</span>
                        </div>
                        <span className={`font-bold ${p.totalScore > 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {p.totalScore > 0 ? '+' : ''}{p.totalScore}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-4 text-xs">
                        <div className="text-center">
                          <p className="text-amber-200/60">场次</p>
                          <p className="text-white font-medium">{p.gamesPlayed}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-amber-200/60">胜率</p>
                          <p className="text-green-400 font-medium">{p.winRate}%</p>
                        </div>
                        <div className="text-center">
                          <p className="text-amber-200/60">均分</p>
                          <p className="text-amber-200 font-medium">{p.avgScore}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Export Button */}
            <button
              onClick={() => {
                if (comparison.length > 0) {
                  const csvContent = [
                    ['昵称', '总得分', '场次', '胜场', '胜率%', '平均分'].join(','),
                    ...comparison.map(p => [p.nickname, p.totalScore, p.gamesPlayed, p.wins, p.winRate, p.avgScore].join(','))
                  ].join('\n');
                  
                  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `麻将战绩_${new Date().toLocaleDateString()}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }
              }}
              disabled={comparison.length === 0}
              className="w-full py-3 bg-white/10 hover:bg-white/20 text-amber-200 font-semibold rounded-2xl border border-white/20 transition-all duration-200 disabled:opacity-50"
            >
              📥 导出数据为 CSV
            </button>
          </>
        )}

        {currentStats?.totalGames === 0 && (
          <div className="bg-white/5 rounded-2xl p-12 text-center border border-white/10">
            <div className="text-5xl mb-4">📊</div>
            <p className="text-amber-200/60">还没有足够的数据进行统计分析</p>
            <p className="text-amber-200/40 text-sm mt-2">请先在房间中录入战绩</p>
          </div>
        )}
      </main>
    </div>
  );
}

// Stat Card Component
function StatCard({ icon, label, value, color }: { 
  icon: React.ReactNode; 
  label: string; 
  value: string; 
  color: string 
}) {
  const colorMap: Record<string, string> = {
    blue: 'from-blue-500/20 to-blue-600/20 text-blue-400',
    green: 'from-green-500/20 to-green-600/20 text-green-400',
    amber: 'from-amber-500/20 to-amber-600/20 text-amber-400',
    purple: 'from-purple-500/20 to-purple-600/20 text-purple-400'
  };

  return (
    <div className={`bg-gradient-to-br ${colorMap[color]} rounded-2xl p-4 border border-white/10`}>
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-xs text-white/60">{label}</span>
      </div>
      <p className="text-2xl font-bold text-white">{value}</p>
    </div>
  );
}

// Simple Trend Chart
function TrendChart({ data }: { data: Array<{ round: number; score: number; rank?: number }> }) {
  if (data.length === 0) return null;

  const maxScore = Math.max(...data.map(d => Math.abs(d.score)), 10);
  const chartHeight = 160;
  const chartWidth = 300;
  const padding = 30;

  const points = data.map((d, i) => {
    const x = padding + (i / Math.max(data.length - 1, 1)) * (chartWidth - padding * 2);
    const y = chartHeight / 2 - (d.score / maxScore) * (chartHeight / 2 - padding);
    return { x, y, ...d };
  });

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-full" preserveAspectRatio="xMidYMid meet">
      {/* Grid lines */}
      <line x1={padding} y1={chartHeight/2} x2={chartWidth-padding} y2={chartHeight/2} stroke="rgba(255,255,255,0.1)" strokeDasharray="4" />
      
      {/* Y-axis labels */}
      <text x="5" y={padding} fill="rgba(255,255,255,0.4)" fontSize="10">+{maxScore}</text>
      <text x="5" y={chartHeight-padding} fill="rgba(255,255,255,0.4)" fontSize="10">-{maxScore}</text>
      
      {/* X-axis labels */}
      {points.map((p, i) => (
        i % Math.ceil(data.length / 5) === 0 ? (
          <text key={i} x={p.x} y={chartHeight-10} fill="rgba(255,255,255,0.4)" fontSize="10" textAnchor="middle">
            R{p.round}
          </text>
        ) : null
      ))}
      
      {/* Area fill */}
      <path
        d={`${pathD} L ${points[points.length-1].x} ${chartHeight/2} L ${points[0].x} ${chartHeight/2} Z`}
        fill="rgba(245, 158, 11, 0.1)"
      />
      
      {/* Line */}
      <path d={pathD} fill="none" stroke="#F59E0B" strokeWidth="2" />
      
      {/* Data points */}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="4" fill={p.score >= 0 ? '#22C55E' : '#EF4444'} />
          <text x={p.x} y={p.y - 8} fill="white" fontSize="9" textAnchor="middle">
            {p.score > 0 ? '+' : ''}{p.score}
          </text>
        </g>
      ))}
    </svg>
  );
}
