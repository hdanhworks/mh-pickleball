'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { checkInByToken, setCheckin } from '@/lib/checkin';

export async function scanCheckin(raw: string) {
  const s = await requireAdmin();
  const res = await checkInByToken(raw, s.username);
  if (res.status !== 'invalid') revalidatePath('/admin', 'layout');
  return res;
}

export async function toggleCheckin(id: string, arrived: boolean) {
  const s = await requireAdmin();
  const res = await setCheckin(id, arrived, s.username);
  revalidatePath('/admin', 'layout');
  return res;
}
