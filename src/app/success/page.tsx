"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";

function SuccessContent() {
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const authKey = searchParams.get("authKey");
  const customerKey = searchParams.get("customerKey");

  useEffect(() => {
    const confirmPayment = async () => {
      try {
        const response = await fetch("/api/payment/confirm", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            authKey,
            customerKey,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "카드 등록 및 첫 결제 승인 중 오류가 발생했습니다.");
        }

        setLoading(false);
      } catch (err: any) {
        setError(err.message);
        setLoading(false);
      }
    };

    if (authKey && customerKey) {
      confirmPayment();
    }
  }, [authKey, customerKey]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground">
        <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-zinc-400 font-bold">카드 등록 및 첫 결제 승인 중입니다...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-4">
        <div className="glass max-w-md w-full p-10 text-center space-y-6">
          <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto text-red-500 text-4xl">❌</div>
          <h1 className="text-2xl font-bold text-red-500">결제 승인 오류</h1>
          <p className="text-zinc-400">{error}</p>
          <Link href="/" className="block w-full py-4 bg-zinc-800 rounded-xl font-bold hover:bg-zinc-700">메인으로 돌아가기</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-4">
      <div className="glass max-w-md w-full p-10 text-center space-y-8 animate-float">
        <div className="w-24 h-24 bg-accent/20 rounded-full flex items-center justify-center mx-auto text-accent text-5xl">
          ✨
        </div>
        <div className="space-y-2">
          <h1 className="text-4xl font-black tracking-tight text-gradient-premium">정기 구독 시작!</h1>
          <p className="text-zinc-400">카드가 성공적으로 등록되었습니다. <br />이제 매달 자동으로 프리미엄 혜택을 누리세요.</p>
        </div>

        <div className="bg-zinc-900/50 rounded-2xl p-6 text-left space-y-4 border border-zinc-800">
          <div className="flex justify-between text-sm">
            <span className="text-zinc-500">정기 결제 금액</span>
            <span className="font-bold">월 100원</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-zinc-500">다음 결제 예정일</span>
            <span className="text-accent font-bold">30일 뒤</span>
          </div>
        </div>

        <Link 
          href="/"
          className="block w-full py-4 bg-gradient-premium rounded-xl font-black text-lg shadow-lg hover:shadow-[0_0_30px_rgba(138,43,226,0.3)] transition-all active:scale-95"
        >
          스튜디오로 돌아가기
        </Link>
      </div>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
