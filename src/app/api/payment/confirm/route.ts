import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: Request) {
  const { authKey, customerKey } = await request.json();

  const secretKey = process.env.TOSS_SECRET_KEY;
  const basicToken = Buffer.from(`${secretKey}:`).toString('base64');

  try {
    // 1. 빌링키(Billing Key) 발급 요청
    const authResponse = await fetch('https://api.tosspayments.com/v1/billing/authorizations/issue', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ authKey, customerKey }),
    });

    const authResult = await authResponse.json();
    if (!authResponse.ok) throw new Error(authResult.message || '빌링키 발급 실패');

    const billingKey = authResult.billingKey;

    // 2. 발급받은 빌링키로 첫 달 결제 즉시 실행
    const paymentResponse = await fetch(`https://api.tosspayments.com/v1/billing/${billingKey}`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        customerKey,
        amount: 100,
        orderId: `FIRST_${Math.random().toString(36).substr(2, 9)}`,
        orderName: 'VibeAI 프리미엄 정기 구독',
      }),
    });

    const paymentResult = await paymentResponse.json();
    if (!paymentResponse.ok) throw new Error(paymentResult.message || '첫 결제 실패');

    // 3. DB 업데이트: 빌링키 저장 및 구독 활성화
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session?.user) {
      const userId = session.user.id;

      // 프로필 업데이트
      await supabase.from('profiles').update({ is_premium: true }).eq('id', userId);

      // 구독 정보 저장 (빌링키 포함)
      await supabase.from('subscriptions').insert({
        user_id: userId,
        plan_id: 'premium',
        status: 'active',
        billing_key: billingKey, // 중요: 나중에 자동 결제할 때 사용
        current_period_start: new Date().toISOString(),
        current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      });
    }

    return NextResponse.json({ success: true, billingKey });

  } catch (error: any) {
    console.error('Recurring payment error:', error);
    return NextResponse.json({ message: error.message || '서버 오류 발생' }, { status: 500 });
  }
}
