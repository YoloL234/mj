import { Router, Request, Response } from 'express';
import { gameRepository } from '../repositories/gameRepository.js';

const router = Router();

// Create game (record scores)
router.post('/rooms/:roomId/games', async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const { playerScores } = req.body;
    
    if (!playerScores || !Array.isArray(playerScores) || playerScores.length === 0) {
      return res.status(400).json({ success: false, error: '玩家得分数据不能为空' });
    }
    
    const { game, scores } = await gameRepository.create({
      room_id: roomId,
      playerScores
    });
    
    return res.json({ 
      success: true, 
      data: { 
        ...game, 
        scores 
      } 
    });
  } catch (error) {
    console.error('Create game error:', error);
    return res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Get games for a room
router.get('/rooms/:roomId/games', async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const games = await gameRepository.findByRoom(roomId);
    return res.json({ success: true, data: games });
  } catch (error) {
    console.error('Get games error:', error);
    return res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Delete game
router.delete('/games/:id', async (req: Request, res: Response) => {
  try {
    const success = await gameRepository.delete(req.params.id);
    if (!success) {
      return res.status(404).json({ success: false, error: '牌局不存在' });
    }
    return res.json({ success: true });
  } catch (error) {
    console.error('Delete game error:', error);
    return res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Get stats for a room
router.get('/rooms/:roomId/stats', async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const { userId } = req.query;
    
    const stats = await gameRepository.getRoomStats(roomId, userId as string | undefined);
    return res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Get stats error:', error);
    return res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Get player comparison for a room
router.get('/rooms/:roomId/comparison', async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const comparison = await gameRepository.getPlayerComparison(roomId);
    return res.json({ success: true, data: comparison });
  } catch (error) {
    console.error('Get comparison error:', error);
    return res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

export default router;
