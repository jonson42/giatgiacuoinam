export interface Entry {
  code: string;
  name?: string;
  dept?: string;
}

/** Một hạng giải: tên giải, phần quà, số người nhận (Top N) */
export interface Prize {
  id: string;
  name: string;
  gift: string;
  icon: string;
  count: number;
}

/** swim: người bơi · sail: thuyền buồm · speed: ca nô · random: sinh vật biển emoji */
export type Theme = 'swim' | 'sail' | 'speed' | 'random';
export type DurationKey = 'fast' | 'medium' | 'drama';
/** ocean: Ocean Fantasy (đêm sao & hải đăng đỏ trắng) · reef: Thủy Cung San Hô (dưới đáy biển pastel) */
export type UiSkin = 'ocean' | 'reef';
/** combined: 1 chặng đua chia tất cả giải · perPrize: mỗi giải một chặng */
export type RaceMode = 'combined' | 'perPrize';

export interface Config {
  theme: Theme;
  duration: DurationKey;
  /** 0 = toàn bộ pool còn lại */
  startCount: number;
  excludeWinners: boolean;
  raceMode: RaceMode;
  currentPrizeId: string | null;
  uiSkin?: UiSkin;
}

export interface RankRow extends Entry {
  /** Thời gian chạm đỉnh hải đăng (giây). null = chưa kịp về đích */
  time: number | null;
}

export interface RaceRecord {
  id: string;
  index: number;
  ts: number;
  /** Các hạng giải được chia trong chặng này, theo thứ tự từ cao xuống thấp */
  tiers: Prize[];
  prizeName: string;
  /** Tổng số người thắng */
  count: number;
  /** Bảng xếp hạng đầy đủ (gồm cả dự phòng khi có người vắng mặt) */
  ranking: RankRow[];
  absent: string[];
}
