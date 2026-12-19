import type { Config, DurationKey, Prize, Theme } from '../types';

export const SAMPLE_TEXT = [
  'NV001 - Nguyễn Văn An - Kinh doanh',
  'NV002 - Trần Thị Bình - Nhân sự',
  'NV003 - Lê Hoàng Cường - IT',
  'NV004 - Phạm Minh Dũng - Kế toán',
  'NV005 - Võ Thị Em - Marketing',
  'NV006 - Đặng Quốc Phong - Vận hành',
  'NV007 - Bùi Thanh Giang - IT',
  'NV008 - Hoàng Gia Huy - Kinh doanh',
  'NV009 - Ngô Thu Hà - Nhân sự',
  'NV010 - Đỗ Anh Khoa - Kho vận',
  'NV011 - Lý Mỹ Linh - Marketing',
  'NV012 - Phan Văn Long - IT',
  'NV013 - Trịnh Bảo Ngọc - Kế toán',
  'NV014 - Dương Tuấn Phát - Kinh doanh',
  'NV015 - Vũ Hải Quân - Vận hành',
  'NV016 - Cao Thị Sương - CSKH',
  'NV017 - Tô Minh Tâm - CSKH',
  'NV018 - Mai Đức Thắng - IT',
  'NV019 - Lâm Kim Uyên - Pháp chế',
  'NV020 - Hồ Thế Vinh - Kho vận',
].join('\n');

export const DURATIONS: Record<DurationKey, { label: string; sec: number; icon: string }> = {
  fast: { label: 'Nhanh', sec: 10, icon: '⚡' },
  medium: { label: 'Vừa', sec: 20, icon: '🚀' },
  drama: { label: 'Kịch tính', sec: 35, icon: '🎭' },
};

export const THEMES: Record<Theme, { label: string; icon: string }> = {
  swim: { label: 'Người bơi', icon: '🏊' },
  sail: { label: 'Thuyền buồm', icon: '⛵' },
  speed: { label: 'Ca nô', icon: '🚤' },
  random: { label: 'Sinh vật biển (emoji)', icon: '🐙' },
};

export const DEFAULT_PRIZES: Prize[] = [
  { id: 'p1', name: 'Giải Nhất', gift: 'Chai rượu quý', icon: '🍾', count: 1 },
  { id: 'p2', name: 'Giải Nhì', gift: 'Thùng bia Heineken', icon: '🍺', count: 1 },
  { id: 'p3', name: 'Giải Ba', gift: 'Chai rượu gạo', icon: '🍶', count: 1 },
  { id: 'p4', name: 'Giải Khuyến Khích', gift: 'Phần quà may mắn', icon: '🎁', count: 5 },
];

export const DEFAULT_CONFIG: Config = {
  theme: 'swim',
  duration: 'medium',
  startCount: 0,
  excludeWinners: true,
  raceMode: 'combined',
  currentPrizeId: 'p1',
  uiSkin: 'ocean',
};
