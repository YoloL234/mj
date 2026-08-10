import { Router, Request, Response } from 'express';
import { roomRepository } from '../repositories/roomRepository.js';

const router = Router();

// Create room
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, creator_id, rules } = req.body;
    
    if (!name || !creator_id) {
      return res.status(400).json({ success: false, error: '房间名和创建者ID不能为空' });
    }
    
    const room = await roomRepository.create(name, creator_id, rules);
    return res.json({ success: true, data: room });
  } catch (error) {
    console.error('Create room error:', error);
    return res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Get room by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const room = await roomRepository.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ success: false, error: '房间不存在' });
    }
    return res.json({ success: true, data: room });
  } catch (error) {
    console.error('Get room error:', error);
    return res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Join room by invite code
router.post('/join', async (req: Request, res: Response) => {
  try {
    const { invite_code, user_id } = req.body;
    
    if (!invite_code || !user_id) {
      return res.status(400).json({ success: false, error: '邀请码和用户ID不能为空' });
    }
    
    const room = await roomRepository.findByInviteCode(invite_code);
    if (!room) {
      return res.status(404).json({ success: false, error: '邀请码无效' });
    }
    
    const member = await roomRepository.join(room.id, user_id);
    return res.json({ 
      success: true, 
      data: { room, member } 
    });
  } catch (error) {
    console.error('Join room error:', error);
    return res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Get user's rooms
router.get('/user/:userId', async (req: Request, res: Response) => {
  try {
    const rooms = await roomRepository.findByMember(req.params.userId);
    return res.json({ success: true, data: rooms });
  } catch (error) {
    console.error('Get user rooms error:', error);
    return res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Delete room
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const success = await roomRepository.delete(req.params.id);
    if (!success) {
      return res.status(404).json({ success: false, error: '房间不存在' });
    }
    return res.json({ success: true });
  } catch (error) {
    console.error('Delete room error:', error);
    return res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

export default router;
