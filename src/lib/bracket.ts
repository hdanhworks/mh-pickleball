// Thuật toán nhánh đấu loại trực tiếp (single elimination) — không phụ thuộc database

export type DraftMatch = {
  round: number;
  slot: number;
  team_a: string | null;
  team_b: string | null;
  winner: string | null;
  is_bye: boolean;
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Số vòng cần cho n đội */
export const roundsFor = (n: number) => Math.max(1, Math.ceil(Math.log2(Math.max(2, n))));

/** Tên vòng theo số đội còn lại */
export function roundName(round: number, totalRounds: number) {
  const left = 2 ** (totalRounds - round + 1);
  if (left === 2) return 'Chung kết';
  if (left === 4) return 'Bán kết';
  if (left === 8) return 'Tứ kết';
  return `Vòng ${round} (${left} đội)`;
}

/**
 * Tạo nhánh đấu.
 * - Số đội không phải 2, 4, 8, 16… → bù bằng lượt "đặc cách" (bye):
 *   chọn NGẪU NHIÊN các đội được đi thẳng vào vòng 2.
 * - Không bao giờ có trận 2 bên đều trống.
 */
export function buildBracket(teamIds: string[]): DraftMatch[] {
  const n = teamIds.length;
  if (n < 2) throw new Error('Cần ít nhất 2 đội để tạo nhánh đấu');

  const R = roundsFor(n);
  const size = 2 ** R; //           số chỗ vòng 1
  const byes = size - n; //          số đội được đặc cách
  const firstSlots = size / 2;

  const teams = shuffle(teamIds);
  const byeTeams = teams.slice(0, byes); //  đội được đặc cách (ngẫu nhiên vì đã xáo)
  const playTeams = teams.slice(byes); //    đội phải đá vòng 1

  // Mỗi slot vòng 1: hoặc [đội bye, trống], hoặc [đội, đội]
  const pairs: [string, string | null][] = [
    ...byeTeams.map((t) => [t, null] as [string, null]),
    ...Array.from({ length: playTeams.length / 2 }, (_, i) => [playTeams[2 * i], playTeams[2 * i + 1]] as [string, string]),
  ];
  // Xáo vị trí các slot để đội bye nằm rải rác trong nhánh
  const placed = shuffle(pairs);

  const matches: DraftMatch[] = [];
  for (let r = 1; r <= R; r++) {
    const count = size / 2 ** r;
    for (let s = 0; s < count; s++) {
      matches.push({ round: r, slot: s, team_a: null, team_b: null, winner: null, is_bye: false });
    }
  }
  const at = (r: number, s: number) => matches.find((m) => m.round === r && m.slot === s)!;

  for (let s = 0; s < firstSlots; s++) {
    const [a, b] = placed[s];
    const m = at(1, s);
    m.team_a = a;
    m.team_b = b;
    if (b === null) {
      // Đặc cách: thắng luôn, đẩy lên vòng 2
      m.is_bye = true;
      m.winner = a;
      if (R > 1) {
        const next = at(2, Math.floor(s / 2));
        if (s % 2 === 0) next.team_a = a;
        else next.team_b = a;
      }
    }
  }
  return matches;
}

/** Ghép cặp ngẫu nhiên danh sách người chơi. Trả về các cặp + người lẻ (nếu số lẻ). */
export function randomPairs<T>(players: T[]): { pairs: [T, T][]; leftover: T | null } {
  const p = shuffle(players);
  const pairs: [T, T][] = [];
  for (let i = 0; i + 1 < p.length; i += 2) pairs.push([p[i], p[i + 1]]);
  return { pairs, leftover: p.length % 2 ? p[p.length - 1] : null };
}
