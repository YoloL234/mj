## 1. 架构设计

```mermaid
flowchart TD
    subgraph 前端应用
        A[React + TypeScript] --> B[Tailwind CSS]
        A --> C[Zustand 状态管理]
        A --> D[React Router 路由]
    end

    subgraph 后端服务
        E[Express.js API] --> F[路由控制器]
        F --> G[业务逻辑层]
        G --> H[数据访问层]
    end

    subgraph 数据层
        H --> I[SQLite 数据库]
        I --> J[本地存储文件]
    end

    subgraph 外部服务
        K[Vercel/Netlify 部署]
    end

    前端应用 -->|HTTP API| 后端服务
    后端服务 -->|读取写入| 数据层
    前端应用 -->|构建部署| K
    后端服务 -->|Serverless 部署| K
```

## 2. 技术说明

- **前端框架**：React@18 + TypeScript + Vite
- **样式方案**：Tailwind CSS@3
- **状态管理**：Zustand
- **路由**：React Router DOM
- **后端框架**：Express@4 + TypeScript
- **数据库**：SQLite（better-sqlite3）
- **部署方案**：Vercel（前端）+ Railway/Render（后端）或一体化部署

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 首页，显示房间列表和快捷入口 |
| `/room/:id` | 房间详情页，战绩录入和实时计分 |
| `/stats/:id` | 统计分析页 |
| `/profile` | 个人中心 |
| `/login` | 登录/注册页 |

## 4. API 定义

### 4.1 认证相关
```typescript
POST /api/auth/register
// 请求: { nickname: string }
// 响应: { id: string, nickname: string, token: string }

POST /api/auth/login
// 请求: { id: string, nickname: string }
// 响应: { id: string, nickname: string, token: string }
```

### 4.2 房间相关
```typescript
POST /api/rooms
// 请求: { name: string, rules: string }
// 响应: { id: string, name: string, rules: string, creatorId: string, members: User[] }

GET /api/rooms/:id
// 响应: { id: string, name: string, rules: string, creator: User, members: User[] }

POST /api/rooms/:id/join
// 请求: { inviteCode: string }
// 响应: { success: boolean, room: Room }

GET /api/rooms/:id/history
// 响应: { games: Game[] }
```

### 4.3 牌局相关
```typescript
POST /api/rooms/:id/games
// 请求: { playerScores: Array<{ playerId: string, score: number, winType: string }> }
// 响应: { id: string, round: number, scores: Score[] }

GET /api/rooms/:id/stats
// 响应: { totalGames: number, winRate: number, avgScore: number, streak: number, trendData: Array }
```

## 5. 服务器架构

```mermaid
flowchart LR
    A[API Routes] --> B[GameController]
    B --> C[GameService]
    C --> D[GameRepository]
    D --> E[(SQLite DB)]
    
    F[RoomController] --> G[RoomService]
    G --> H[RoomRepository]
    H --> E
```

## 6. 数据模型

### 6.1 ER 图
```mermaid
erDiagram
    USER ||--o{ ROOM : creates
    USER ||--o{ ROOM_MEMBER : joins
    ROOM ||--o{ ROOM_MEMBER : has
    ROOM ||--o{ GAME : contains
    GAME ||--o{ SCORE : has
    USER ||--o{ SCORE : gets

    USER {
        string id PK
        string nickname
        string avatar
        datetime created_at
    }

    ROOM {
        string id PK
        string name
        string rules
        string creator_id FK
        string invite_code
        datetime created_at
    }

    ROOM_MEMBER {
        string id PK
        string room_id FK
        string user_id FK
        datetime joined_at
    }

    GAME {
        string id PK
        string room_id FK
        int round
        datetime started_at
        datetime ended_at
    }

    SCORE {
        string id PK
        string game_id FK
        string user_id FK
        int score
        string win_type
        int rank
    }
```

### 6.2 DDL 语句

```sql
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    nickname TEXT NOT NULL,
    avatar TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE rooms (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    rules TEXT,
    creator_id TEXT NOT NULL,
    invite_code TEXT UNIQUE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (creator_id) REFERENCES users(id)
);

CREATE TABLE room_members (
    id TEXT PRIMARY KEY,
    room_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (room_id) REFERENCES rooms(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE games (
    id TEXT PRIMARY KEY,
    room_id TEXT NOT NULL,
    round INTEGER NOT NULL,
    started_at DATETIME,
    ended_at DATETIME,
    FOREIGN KEY (room_id) REFERENCES rooms(id)
);

CREATE TABLE scores (
    id TEXT PRIMARY KEY,
    game_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    score INTEGER NOT NULL,
    win_type TEXT,
    rank INTEGER,
    FOREIGN KEY (game_id) REFERENCES games(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX idx_rooms_creator ON rooms(creator_id);
CREATE INDEX idx_games_room ON games(room_id);
CREATE INDEX idx_scores_game ON scores(game_id);
CREATE INDEX idx_scores_user ON scores(user_id);
```

## 7. 项目结构

```
mj/
├── src/                    # 前端源码
│   ├── components/         # 可复用组件
│   │   ├── ScoreBoard/     # 计分板组件
│   │   ├── GameForm/       # 战绩录入表单
│   │   ├── StatsChart/     # 统计图表
│   │   └── RoomCard/       # 房间卡片
│   ├── pages/              # 页面
│   │   ├── Home/           # 首页
│   │   ├── Room/           # 房间页
│   │   ├── Stats/          # 统计页
│   │   └── Profile/        # 个人中心
│   ├── hooks/              # 自定义Hooks
│   ├── store/              # Zustand状态
│   ├── utils/              # 工具函数
│   ├── types/              # 类型定义
│   └── App.tsx
├── api/                    # 后端源码
│   ├── routes/             # API路由
│   ├── controllers/        # 控制器
│   ├── services/           # 业务逻辑
│   ├── repositories/       # 数据访问
│   └── db/                 # 数据库
├── shared/                 # 前后端共享类型
└── package.json
```
