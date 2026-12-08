import { toTransactionsCsv } from '@/lib/csv';
import { listAllTransactionsWithCategory } from '@/lib/data/transactions';
import { bangkokToday } from '@/lib/months';
import { createServerSupabase } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createServerSupabase();
  const rows = await listAllTransactionsWithCategory(supabase);
  const csv = toTransactionsCsv(rows);

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="transactions-${bangkokToday()}.csv"`,
    },
  });
}
