import { requireAdmin } from '@/lib/auth';
import Scanner from '@/components/admin/Scanner';

export const metadata = { title: 'Quét QR · Admin' };

export default async function ScanPage() {
  await requireAdmin();
  return <Scanner />;
}
