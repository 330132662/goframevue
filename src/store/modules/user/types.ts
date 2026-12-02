export interface UserState {
  name?: string;
  nickname?: string;
  mobile?: string;
  email?: string;
  avatar?: string;
  introduction?: string;
  id?: number;
  business_id?: number;
  // 多租户身份（来自后端 getUserinfo，token ctx 下发，前端不可改）
  tenant_id?: number;
  is_platform?: boolean;
  user_type?: string;
  rooturls?: any;
  defrooturl?: string;
  sessionTimeout?: boolean;
  btnroles?: string[];
  createtime?: string;
  pwd_reset_time?: string;
}
