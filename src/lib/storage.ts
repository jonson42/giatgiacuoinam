import { useEffect, useState } from 'react';
import type { Prize, RaceRecord, RankRow } from '../types';

const PREFIX = 'fepv.race.v2.';

export function usePersisted<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw != null) return JSON.parse(raw) as T;
    } catch {
      /* ignore */
    }
    return initial;
  });
  useEffect(() => {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* quota / private mode */
    }
  }, [key, value]);
  return [value, setValue] as const;
}

/** Danh sách người thắng thực tế (đã bỏ người vắng mặt, bù bằng người xếp sau) */
export function winnersOf(rec: RaceRecord): RankRow[] {
  return rec.ranking.filter((r) => !rec.absent.includes(r.code)).slice(0, rec.count);
}

export interface Award {
  row: RankRow;
  tier: Prize;
  /** hạng trong giải (1..count) */
  tierRank: number;
  /** hạng chung cuộc */
  overall: number;
}

/** Chia người thắng cho từng hạng giải theo thứ tự */
export function awardsOf(rec: RaceRecord): Award[] {
  const winners = winnersOf(rec);
  const out: Award[] = [];
  let i = 0;
  for (const tier of rec.tiers) {
    for (let k = 0; k < tier.count; k++) {
      const row = winners[i];
      if (!row) return out;
      out.push({ row, tier, tierRank: k + 1, overall: i + 1 });
      i++;
    }
  }
  return out;
}
