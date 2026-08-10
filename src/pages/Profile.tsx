import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store';
import { User, LogOut, Edit2, Check, X } from 'lucide-react';

export default function Profile() {
  const navigate = useNavigate();
  const user = useAppStore((state) => state.user);
  const updateUser = useAppStore((state) => state.updateUser);
  const logout = useAppStore((state) => state.logout);
  const rooms = useAppStore((state) => state.rooms);
  const loadRooms = useAppStore((state) => state.loadRooms);

  const [editing, setEditing] = useState(false);
  const [newNickname, setNewNickname] = useState(user?.nickname || '');

  const handleSave = async () => {
    if (newNickname.trim() && user) {
      await updateUser({ nickname: newNickname.trim() });
      setEditing(false);
    }
  };

  const handleLogout = () => {
    if (confirm('确定要退出登录吗？')) {
      logout();
      navigate('/login');
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-950 to-amber-950 flex items-center justify-center">
        <div className="text-center">
          <p className="text-amber-200 mb-4">请先登录</p>
          <button 
            onClick={() => navigate('/login')}
            className="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl"
          >
            去登录
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-950 via-red-900 to-amber-950">
      {/* Header */}
      <header className="sticky top-0 z-10 backdrop-blur-xl bg-black/20 border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <h1 className="text-xl font-bold text-white">个人中心</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* User Info Card */}
        <div className="bg-white/10 rounded-2xl p-6 border border-white/10">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-amber-600 rounded-full flex items-center justify-center">
              <User size={32} className="text-white" />
            </div>
            <div className="flex-1">
              {editing ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newNickname}
                    onChange={(e) => setNewNickname(e.target.value)}
                    className="px-3 py-2 bg-white/10 border border-white/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                    autoFocus
                  />
                  <button
                    onClick={handleSave}
                    className="p-2 bg-green-500 hover:bg-green-600 text-white rounded-lg"
                  >
                    <Check size={18} />
                  </button>
                  <button
                    onClick={() => {
                      setEditing(false);
                      setNewNickname(user.nickname);
                    }}
                    className="p-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg"
                  >
                    <X size={18} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-white">{user.nickname}</h2>
                    <button
                      onClick={() => setEditing(true)}
                      className="p-1 text-amber-300 hover:text-amber-200"
                    >
                      <Edit2 size={16} />
                    </button>
                  </div>
                  <p className="text-amber-200/60 text-sm">ID: {user.id.slice(0, 8)}...</p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
          <h3 className="text-amber-200 font-medium mb-4">我的房间</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/5 rounded-xl p-4 text-center">
              <p className="text-3xl font-bold text-amber-400">{rooms.length}</p>
              <p className="text-amber-200/60 text-sm">参与房间</p>
            </div>
            <div className="bg-white/5 rounded-xl p-4 text-center">
              <p className="text-3xl font-bold text-green-400">{rooms.filter(r => r.creator_id === user.id).length}</p>
              <p className="text-amber-200/60 text-sm">创建房间</p>
            </div>
          </div>
        </div>

        {/* Created Rooms */}
        {rooms.filter(r => r.creator_id === user.id).length > 0 && (
          <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
            <h3 className="text-amber-200 font-medium mb-3">我创建的房间</h3>
            <div className="space-y-2">
              {rooms
                .filter(r => r.creator_id === user.id)
                .map(room => (
                  <div 
                    key={room.id}
                    className="flex items-center justify-between p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors"
                    onClick={() => {
                      navigate(`/room/${room.id}`);
                    }}
                  >
                    <div>
                      <p className="text-white font-medium">{room.name}</p>
                      <p className="text-amber-200/60 text-xs">邀请码: {room.invite_code}</p>
                    </div>
                    <span className="text-amber-300">→</span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Joined Rooms */}
        {rooms.filter(r => r.creator_id !== user.id).length > 0 && (
          <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
            <h3 className="text-amber-200 font-medium mb-3">我加入的房间</h3>
            <div className="space-y-2">
              {rooms
                .filter(r => r.creator_id !== user.id)
                .map(room => (
                  <div 
                    key={room.id}
                    className="flex items-center justify-between p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors"
                    onClick={() => {
                      navigate(`/room/${room.id}`);
                    }}
                  >
                    <div>
                      <p className="text-white font-medium">{room.name}</p>
                      <p className="text-amber-200/60 text-xs">创建者: {room.creator?.nickname}</p>
                    </div>
                    <span className="text-amber-300">→</span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          className="w-full py-4 bg-red-500/20 hover:bg-red-500/30 text-red-300 font-semibold rounded-2xl border border-red-500/30 transition-all duration-200 flex items-center justify-center gap-2"
        >
          <LogOut size={20} />
          <span>退出登录</span>
        </button>

        {/* Refresh Button */}
        <button
          onClick={() => loadRooms()}
          className="w-full py-3 bg-white/10 hover:bg-white/20 text-amber-200 font-medium rounded-2xl border border-white/10 transition-all duration-200"
        >
          🔄 刷新数据
        </button>
      </main>
    </div>
  );
}
