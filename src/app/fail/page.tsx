"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function FailContent() {
  const searchParams = useSearchParams();
  const errorCode = searchParams.get("code");
  const errorMessage = searchParams.get("message");

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-4">
      <div className="glass max-w-md w-full p-10 text-center space-y-8">
        <div className="w-24 h-24 bg-red-500/20 rounded-full flex items-center justify-center mx-auto text-red-500 text-5xl">
          ❌
        </div>
        <div className="space-y-2">
          <h1 className="text-4xl font-black tracking-tight text-red-500">결제 실패</h1>
          <p className="text-zinc-400">결제 도중 오류가 발생했습니다. <br />다시 시도해 주세요.</p>
        </div>

        <div className="bg-zinc-900/50 rounded-2xl p-6 text-left border border-red-500/20">
          <p className="text-xs text-zinc-500 uppercase tracking-widest font-bold mb-2">Error Details</p>
          <p className="text-sm font-medium text-red-400">[{errorCode}] {errorMessage}</p>
        </div>

        <Link 
          href="/"
          className="block w-full py-4 bg-zinc-800 rounded-xl font-black text-lg hover:bg-zinc-700 transition-all active:scale-95"
        >
          메인으로 돌아가기
        </Link>
      </div>
    </div>
  );
}

export default function FailPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <FailContent />
    </Suspense>
  );
}
