import { supabase } from '../db/supabase.js';

export interface User {
  id: string;
  nickname: string;
  avatar?: string;
  created_at?: string;
}

export const userRepository = {
  async findById(id: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();
    if (error) return null;
    return data as User;
  },

  async findByNickname(nickname: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('nickname', nickname)
      .maybeSingle();
    if (error || !data) return null;
    return data as User;
  },

  async create(nickname: string): Promise<User> {
    const id = crypto.randomUUID();
    const { data, error } = await supabase
      .from('users')
      .insert({ id, nickname })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as User;
  },

  async update(id: string, data: Partial<Pick<User, 'nickname' | 'avatar'>>): Promise<User | null> {
    const updateData: Record<string, string> = {};
    if (data.nickname !== undefined) updateData.nickname = data.nickname;
    if (data.avatar !== undefined) updateData.avatar = data.avatar;
    
    if (Object.keys(updateData).length === 0) return this.findById(id);
    
    const { data: updated, error } = await supabase
      .from('users')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
    if (error) return null;
    return updated as User;
  }
};
