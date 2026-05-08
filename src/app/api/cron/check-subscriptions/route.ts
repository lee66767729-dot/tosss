import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(request: Request) {
  // 1. Vercel Cron 보안 체크
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  const secretKey = process.env.TOSS_SECRET_KEY;
  const basicToken = Buffer.from(`${secretKey}:`).toString('base64');

  try {
    // 2. 오늘 구독이 만료되는 활성 구독자 조회
    const now = new Date().toISOString();
    const { data: expiredSubscriptions, error: fetchError } = await supabase
      .from('subscriptions')
      .select('*, profiles(id, email)')
      .eq('status', 'active')
      .lte('current_period_end', now);

    if (fetchError) throw fetchError;

    const results = [];

    // 3. 각 구독 건에 대해 자동 결제 실행
    for (const sub of (expiredSubscriptions || [])) {
      try {
        const response = await fetch(`https://api.tosspayments.com/v1/billing/${sub.billing_key}`, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${basicToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            customerKey: sub.user_id.replace(/-/g, "_"),
            amount: 100,
            orderId: `CRON_${sub.id.slice(0, 8)}_${Date.now()}`,
            orderName: 'VibeAI 정기 구독 갱신',
          }),
        });

        const data = await response.json();

        if (response.ok) {
          // 결제 성공 시 구독 기간 연장
          await supabase
            .from('subscriptions')
            .update({
              current_period_start: now,
              current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            })
            .eq('id', sub.id);
          
          results.push({ userId: sub.user_id, status: 'success' });
        } else {
          // 결제 실패 시 구독 상태 변경
          await supabase
            .from('subscriptions')
            .update({ status: 'past_due' })
            .eq('id', sub.id);
          
          results.push({ userId: sub.user_id, status: 'failed', reason: data.message });
        }
      } catch (e: any) {
        results.push({ userId: sub.user_id, status: 'error', reason: e.message });
      }
    }

    return NextResponse.json({ processed: results.length, results });

  } catch (error: any) {
    console.error('Cron job error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
