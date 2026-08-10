import { Router, Request, Response } from 'express';
import { userRepository } from '../repositories/userRepository.js';

const router = Router();

// Register / Login (simple nickname-based)
router.post('/auth', async (req: Request, res: Response) => {
  try {
    const { nickname } = req.body;
    
    if (!nickname || nickname.trim().length === 0) {
      return res.status(400).json({ success: false, error: '昵称不能为空' });
    }
    
    const trimmedNickname = nickname.trim();
    
    // Try to find existing user by nickname
    let user = await userRepository.findByNickname(trimmedNickname);
    
    if (user) {
      return res.json({
        success: true,
        data: user
      });
    }
    
    // Create new user
    user = await userRepository.create(trimmedNickname);
    return res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Auth error:', error);
    return res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Get user by ID
router.get('/users/:id', async (req: Request, res: Response) => {
  try {
    const user = await userRepository.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, error: '用户不存在' });
    }
    return res.json({ success: true, data: user });
  } catch (error) {
    console.error('Get user error:', error);
    return res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Update user
router.put('/users/:id', async (req: Request, res: Response) => {
  try {
    const { nickname, avatar } = req.body;
    const user = await userRepository.update(req.params.id, { nickname, avatar });
    if (!user) {
      return res.status(404).json({ success: false, error: '用户不存在' });
    }
    return res.json({ success: true, data: user });
  } catch (error) {
    console.error('Update user error:', error);
    return res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

export default router;
