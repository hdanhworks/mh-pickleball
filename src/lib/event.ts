// ============================================================
//  NỘI DUNG THIỆP — sửa file này là đủ
// ============================================================

export const EVENT = {
  title: "MH' Pickleball Open 2027",
  host: 'Ada',
  celebration: "Ada's 23rd b'day",
  // Mỗi phần tử là 1 dòng (để xuống dòng giống thiết kế)
  intro: ['Please join us for an evening of friendly competition,', 'double matches, and a little celebration.'],

  date: 'Sunday - January 3rd, 2027',
  time: { from: '5pm.', to: '9pm.' },

  location: {
    name: 'Minh Hao Pickleball',
    address: '30B Street 40, An Khanh Ward, HCMC',
    // Thay bằng link Google Maps chính xác (vd: https://maps.app.goo.gl/...)
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Minh Hao Pickleball 30B Street 40 An Khanh'),
  },

  timeline: [
    { time: '5.00', label: 'Check-in & photos' },
    { time: '5.30', label: 'Food & socializing' },
    { time: '6.30', label: 'Warm-up & practice' },
    { time: '7.30', label: 'Mixed Double Tournament', highlight: true },
    { time: '9.00', label: 'Awards & group photos' },
  ],
};

export type Rsvp = 'pending' | 'yes' | 'no';

export interface Guest {
  id: string;
  slug: string;
  display_name: string;
  note: string | null;
  rsvp: Rsvp;
  has_partner: boolean | null;
  partner_name: string | null;
  rsvp_at: string | null;
  checkin_token: string;
  checked_in_at: string | null;
  checked_in_by: string | null;
  opened_at: string | null;
  open_count: number;
  created_at: string;
}

export interface Team {
  id: string;
  player1_id: string | null;
  player1_name: string;
  player2_id: string | null;
  player2_name: string;
  source: 'partner' | 'random' | 'manual';
  created_at: string;
}

export interface Match {
  id: string;
  round: number;
  slot: number;
  team_a: string | null;
  team_b: string | null;
  winner: string | null;
  is_bye: boolean;
}

/** Bỏ dấu tiếng Việt + viết thường — dùng để tìm kiếm / so tên */
export const fold = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

/** Nội dung mã QR check-in: là 1 link. Admin quét bằng camera iPhone cũng check-in được. */
export const checkinUrl = (token: string) => `${siteUrl()}/admin/c/${token}`;

export const teamName = (t: Pick<Team, 'player1_name' | 'player2_name'>) => `${t.player1_name} & ${t.player2_name}`;
