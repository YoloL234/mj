import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store';
import { Play } from 'lucide-react';

export default function Login() {
  const [nickname, setNickname] = useState('');
  const navigate = useNavigate();
  const login = useAppStore((state) => state.login);
  const user = useAppStore((state) => state.user);
  const isLoading = useAppStore((state) => state.isLoading);
  const error = useAppStore((state) => state.error);

  // 登录成功后跳转到首页
  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nickname.trim()) {
      await login(nickname.trim());
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-900 via-red-800 to-amber-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 shadow-xl mb-4">
            <span className="text-4xl">🀄</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">麻将战绩</h1>
          <p className="text-amber-200">记录每一局，见证你的辉煌</p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20">
          <div className="mb-6">
            <label className="block text-amber-200 text-sm font-medium mb-2">
              输入你的昵称
            </label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="例如：麻将高手"
              className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent"
              autoFocus
            />
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-400 rounded-lg text-red-100 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={!nickname.trim() || isLoading}
            className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold rounded-xl shadow-lg transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <span>登录中...</span>
            ) : (
              <>
                <Play size={20} />
                <span>开始使用</span>
              </>
            )}
          </button>

          <p className="text-amber-200/60 text-xs text-center mt-4">
            无需注册，输入昵称即可开始
          </p>
        </form>

        {/* Features */}
        <div className="mt-8 grid grid-cols-3 gap-4 text-center">
          <div className="bg-white/5 rounded-xl p-3">
            <div className="text-2xl mb-1">📊</div>
            <div className="text-amber-200 text-xs">实时统计</div>
          </div>
          <div className="bg-white/5 rounded-xl p-3">
            <div className="text-2xl mb-1">👥</div>
            <div className="text-amber-200 text-xs">多人协作</div>
          </div>
          <div className="bg-white/5 rounded-xl p-3">
            <div className="text-2xl mb-1">📈</div>
            <div className="text-amber-200 text-xs">趋势分析</div>
          </div>
        </div>
      </div>
    </div>
  );
}
