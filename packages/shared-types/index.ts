export interface UserDto {
  id: string;
  email: string;
  nameAr?: string | null;
  nameEn?: string | null;
  phone?: string | null;
  isEmailVerified: boolean;
  createdAt: string;
}

export interface AuthResponseDto {
  accessToken: string;
  refreshToken: string;
}
