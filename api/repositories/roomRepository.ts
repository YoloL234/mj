import { supabase } from '../db/supabase.js';

export interface Room {
  id: string;
  name: string;
  rules?: string;
  creator_id: string;
  invite_code: string;
  created_at?: string;
}

export interface RoomMember {
  id: string;
  room_id: string;
  user_id: string;
  joined_at?: string;
}

function generateInviteCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export const roomRepository = {
  async findById(id: string) {
    const { data: room, error } = await supabase
      .from('rooms')
      .select(`
        *,
        creator:users!rooms_creator_id_fkey(id, nickname)
      `)
      .eq('id', id)
      .single();
    
    if (error || !room) return null;
    
    // Get members
    const { data: members } = await supabase
      .from('room_members')
      .select(`
        user_id,
        joined_at,
        user:users!room_members_user_id_fkey(id, nickname, avatar)
      `)
      .eq('room_id', id);
    
    const memberList = (members || []).map((m: any) => ({
      user_id: m.user_id,
      nickname: m.user?.nickname || '未知用户',
      avatar: m.user?.avatar
    }));
    
    return {
      ...room,
      creator: room.creator ? { id: room.creator.id, nickname: room.creator.nickname } : undefined,
      members: memberList,
      member_count: memberList.length
    };
  },

  async findByInviteCode(code: string): Promise<Room | null> {
    const { data, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('invite_code', code)
      .maybeSingle();
    if (error || !data) return null;
    return data as Room;
  },

  async findByMember(userId: string): Promise<any[]> {
    // 获取用户加入的房间ID
    const { data: memberRooms } = await supabase
      .from('room_members')
      .select('room_id')
      .eq('user_id', userId);
    
    const memberRoomIds = (memberRooms || []).map(m => m.room_id);
    
    // 获取用户创建的房间 + 加入的房间
    let query = supabase
      .from('rooms')
      .select(`
        *,
        creator:users!rooms_creator_id_fkey(id, nickname)
      `);
    
    if (memberRoomIds.length > 0) {
      query = query.or(`creator_id.eq.${userId},id.in.(${memberRoomIds.join(',')})`);
    } else {
      query = query.eq('creator_id', userId);
    }
    
    const { data: rooms, error } = await query;
    if (error || !rooms) return [];
    
    // 获取每个房间的成员数
    const roomIds = rooms.map(r => r.id);
    if (roomIds.length === 0) return [];
    
    const { data: allMembers } = await supabase
      .from('room_members')
      .select('room_id')
      .in('room_id', roomIds);
    
    const memberCountMap: Record<string, number> = {};
    (allMembers || []).forEach(m => {
      memberCountMap[m.room_id] = (memberCountMap[m.room_id] || 0) + 1;
    });
    
    return rooms.map(room => ({
      ...room,
      creator: room.creator ? { id: room.creator.id, nickname: room.creator.nickname } : undefined,
      member_count: memberCountMap[room.id] || 0
    }));
  },

  async create(name: string, creatorId: string, rules?: string): Promise<Room> {
    const id = crypto.randomUUID();
    let inviteCode = generateInviteCode();
    
    // 确保邀请码唯一
    while (true) {
      const existing = await this.findByInviteCode(inviteCode);
      if (!existing) break;
      inviteCode = generateInviteCode();
    }
    
    const { data: room, error } = await supabase
      .from('rooms')
      .insert({ id, name, rules, creator_id: creatorId, invite_code: inviteCode })
      .select()
      .single();
    
    if (error) throw new Error(error.message);
    
    // 自动添加创建者为成员
    const memberId = crypto.randomUUID();
    await supabase
      .from('room_members')
      .insert({ id: memberId, room_id: id, user_id: creatorId });
    
    return room as Room;
  },

  async join(roomId: string, userId: string): Promise<RoomMember | null> {
    // 检查是否已经是成员
    const { data: existing } = await supabase
      .from('room_members')
      .select('*')
      .eq('room_id', roomId)
      .eq('user_id', userId)
      .maybeSingle();
    
    if (existing) return existing as RoomMember;
    
    const memberId = crypto.randomUUID();
    const { data, error } = await supabase
      .from('room_members')
      .insert({ id: memberId, room_id: roomId, user_id: userId })
      .select()
      .single();
    
    if (error) return null;
    return data as RoomMember;
  },

  async delete(id: string): Promise<boolean> {
    // 删除相关分数
    const { data: games } = await supabase
      .from('games')
      .select('id')
      .eq('room_id', id);
    
    const gameIds = (games || []).map(g => g.id);
    if (gameIds.length > 0) {
      await supabase.from('scores').delete().in('game_id', gameIds);
    }
    
    // 删除牌局
    await supabase.from('games').delete().eq('room_id', id);
    // 删除成员
    await supabase.from('room_members').delete().eq('room_id', id);
    // 删除房间
    const { error } = await supabase.from('rooms').delete().eq('id', id);
    
    return !error;
  }
};
