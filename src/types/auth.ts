/** 小米 API 凭据 */
export interface MiCredential {
  cUserId?: string;
  passToken?: string;
  serviceToken?: string;
  ssecurity?: string;
  userId?: string;
}

/** 小米登录会话 */
export interface AuthSession {
  credential: MiCredential;
  loginTime: string;
  mode: 'qr' | 'password';
  newDomain: boolean;
  region?: string;
  sid: string;
}

export interface UserProfile {
  account?: string;
  nickName?: string;
  icon?: string;
  region?: string;
  safeEmail?: string;
  safePhone?: string;
  userId: string;
}
