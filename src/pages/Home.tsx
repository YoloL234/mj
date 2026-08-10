import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store';
import { Plus, LogIn, Trash2, Share2, User } from 'lucide-react';

interface Room {
  id: string;
  name: string;
  rules?: string;
  creator_id: string;
  invite_code: string;
  created_at: string;
  creator?: { id: string; nickname: string };
  member_count?: number;
}

export default function Home() {
  const navigate = useNavigate();
  const user = useAppStore((state) => state.user);
  const rooms = useAppStore((state) => state.rooms);
  const loadRooms = useAppStore((state) => state.loadRooms);
  const createRoom = useAppStore((state) => state.createRoom);
  const joinRoom = useAppStore((state) => state.joinRoom);
  const deleteRoom = useAppStore((state) => state.deleteRoom);
  const isLoading = useAppStore((state) => state.isLoading);
  const error = useAppStore((state) => state.error);
  const setError = useAppStore((state) => state.setError);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomRules, setNewRoomRules] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      loadRooms();
    }
  }, [user, loadRooms]);

  const handleCreateRoom = async () => {
    if (!newRoomName.trim()) return;
    await createRoom(newRoomName.trim(), newRoomRules || undefined);
    setNewRoomName('');
    setNewRoomRules('');
    setShowCreateModal(false);
    // 创建成功后跳转到最新创建的房间
    const rooms = useAppStore.getState().rooms;
    if (rooms.length > 0) {
      navigate(`/room/${rooms[0].id}`);
    }
  };

  const handleJoinRoom = async () => {
    if (!joinCode.trim()) return;
    const result = await joinRoom(joinCode.trim().toUpperCase());
    setJoinCode('');
    setShowJoinModal(false);
    // 加入成功后跳转到房间
    const currentRoom = useAppStore.getState().currentRoom;
    if (currentRoom) {
      navigate(`/room/${currentRoom.id}`);
    }
  };

  const handleDeleteRoom = async (id: string) => {
    if (confirm('确定要删除这个房间吗？所有相关数据都会被清除。')) {
      setDeletingId(id);
      await deleteRoom(id);
      setDeletingId(null);
    }
  };

  const handleCopyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code).then(() => {
      alert(`邀请码 ${code} 已复制到剪贴板`);
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-950 via-red-900 to-amber-950">
      {/* Header */}
      <header className="sticky top-0 z-10 backdrop-blur-xl bg-black/20 border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🀄</span>
            <h1 className="text-xl font-bold text-white">麻将战绩</h1>
          </div>
          <button
            onClick={() => navigate('/profile')}
            className="flex items-center gap-2 text-amber-200 hover:text-white transition-colors"
          >
            <User size={18} />
            <span className="font-medium">{user?.nickname}</span>
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-4 p-3 bg-red-500/20 border border-red-400 rounded-lg text-red-100 text-sm flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="ml-2 text-red-200 hover:text-white">✕</button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center justify-center gap-2 py-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold rounded-2xl shadow-lg transition-all duration-200 active:scale-95"
          >
            <Plus size={20} />
            <span>创建房间</span>
          </button>
          <button
            onClick={() => setShowJoinModal(true)}
            className="flex items-center justify-center gap-2 py-4 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-2xl border border-white/20 transition-all duration-200 active:scale-95"
          >
            <LogIn size={20} />
            <span>加入房间</span>
          </button>
        </div>

        {/* Room List */}
        <div>
          <h2 className="text-lg font-semibold text-amber-200 mb-4">我的房间</h2>
          
          {rooms.length === 0 ? (
            <div className="bg-white/5 rounded-2xl p-12 text-center border border-white/10">
              <div className="text-5xl mb-4">🎴</div>
              <p className="text-amber-200/60">还没有房间，创建一个或加入朋友的房间开始记录吧！</p>
            </div>
          ) : (
            <div className="space-y-4">
              {rooms.map((room) => (
                <div
                  key={room.id}
                  className="bg-white/10 hover:bg-white/15 rounded-2xl p-5 border border-white/10 transition-all duration-200 cursor-pointer group"
                  onClick={() => navigate(`/room/${room.id}`)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-white mb-1">{room.name}</h3>
                      {room.rules && (
                        <p className="text-amber-200/70 text-sm mb-2">规则：{room.rules}</p>
                      )}
                      <div className="flex items-center gap-4 text-xs text-amber-200/60">
                        <span>创建者：{room.creator?.nickname || '未知'}</span>
                        <span>成员：{room.member_count || 0}人</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyInviteCode(room.invite_code);
                        }}
                        className="p-2 text-amber-300 hover:text-amber-200 hover:bg-white/10 rounded-lg transition-colors"
                        title="复制邀请码"
                      >
                        <Share2 size={18} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteRoom(room.id);
                        }}
                        disabled={deletingId === room.id}
                        className="p-2 text-red-300 hover:text-red-200 hover:bg-red-500/20 rounded-lg transition-colors disabled:opacity-50"
                        title="删除房间"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                  
                  {/* Invite Code Display */}
                  <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between">
                    <span className="text-xs text-amber-200/60">邀请码</span>
                    <code className="text-amber-400 font-mono font-bold text-lg tracking-wider">
                      {room.invite_code}
                    </code>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Create Room Modal */}
      {showCreateModal && (
        <Modal onClose={() => setShowCreateModal(false)} title="创建房间">
          <div className="space-y-4">
            <div>
              <label className="block text-amber-200 text-sm font-medium mb-2">房间名称</label>
              <input
                type="text"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="例如：周末麻将局"
                className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-amber-400"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-amber-200 text-sm font-medium mb-2">麻将规则（可选）</label>
              <select
                value={newRoomRules}
                onChange={(e) => setNewRoomRules(e.target.value)}
                className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="" className="bg-red-900">不指定</option>
                <option value="血战到底" className="bg-red-900">血战到底</option>
                <option value="换三张" className="bg-red-900">换三张</option>
                <option value="定缺" className="bg-red-900">定缺</option>
                <option value="血流成河" className="bg-red-900">血流成河</option>
                <option value="其他" className="bg-red-900">其他</option>
              </select>
            </div>
            <button
              onClick={handleCreateRoom}
              disabled={!newRoomName.trim() || isLoading}
              className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold rounded-xl shadow-lg transition-all duration-200 disabled:opacity-50"
            >
              {isLoading ? '创建中...' : '创建房间'}
            </button>
          </div>
        </Modal>
      )}

      {/* Join Room Modal */}
      {showJoinModal && (
        <Modal onClose={() => setShowJoinModal(false)} title="加入房间">
          <div className="space-y-4">
            <div>
              <label className="block text-amber-200 text-sm font-medium mb-2">邀请码</label>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="输入6位邀请码"
                maxLength={6}
                className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-amber-400 text-center text-2xl font-mono tracking-widest uppercase"
                autoFocus
              />
            </div>
            <button
              onClick={handleJoinRoom}
              disabled={joinCode.length < 4 || isLoading}
              className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold rounded-xl shadow-lg transition-all duration-200 disabled:opacity-50"
            >
              {isLoading ? '加入中...' : '加入房间'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// Modal Component
function Modal({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-md bg-gradient-to-br from-red-900 to-red-950 rounded-3xl p-6 shadow-2xl border border-white/20"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <button onClick={onClose} className="text-white/60 hover:text-white text-xl">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
