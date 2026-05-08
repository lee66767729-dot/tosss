"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

interface Track {
  id: string;
  title: string;
  genre: string;
  url: string;
  duration: string;
}

declare global {
  interface Window {
    TossPayments: any;
  }
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [usageCount, setUsageCount] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [modalType, setModalType] = useState<"limit" | "manual">("limit");
  
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Load user session and profile from Supabase
  useEffect(() => {
    const fetchUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        
        // Fetch profile data
        const { data: profile } = await supabase
          .from('profiles')
          .select('free_generations_left, is_premium')
          .eq('id', session.user.id)
          .single();
        
        if (profile) {
          setUsageCount(3 - (profile.free_generations_left || 0));
          setIsPremium(profile.is_premium || false);
        }
      }
      setLoading(false);
    };

    fetchUser();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          setUser(session.user);
        } else {
          setUser(null);
          setIsPremium(false);
          setUsageCount(0);
        }
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.refresh();
  };

  const openPaymentModal = (type: "limit" | "manual") => {
    if (!user) {
      router.push("/auth");
      return;
    }
    setModalType(type);
    setShowPaymentModal(true);
  };

  const handlePayment = async () => {
    if (!window.TossPayments) {
      alert("결제 모듈을 불러오는 중입니다. 잠시 후 다시 시도해 주세요.");
      return;
    }

    const tossPayments = window.TossPayments("test_ck_D5mOjkOJ8ZY9P19v1KdgBVWpvxae");
    
    try {
      // 정기 결제를 위한 빌링 인증 요청
      await tossPayments.requestBillingAuth("CARD", {
        customerKey: user.id.replace(/-/g, "_"), // 특수문자 제외한 유니크 키
        successUrl: `${window.location.origin}/success`,
        failUrl: `${window.location.origin}/fail`,
      });
    } catch (error) {
      console.error("Billing auth request failed:", error);
      alert("카드 등록 요청 중 오류가 발생했습니다.");
    }
  };

  const handleGenerate = async () => {
    if (!user) {
      router.push("/auth");
      return;
    }

    if (!isPremium && usageCount >= 3) {
      openPaymentModal("limit");
      return;
    }

    if (!prompt.trim()) return;

    setIsGenerating(true);
    
    // Simulate AI Generation
    setTimeout(async () => {
      const newTrack: Track = {
        id: Math.random().toString(36).substr(2, 9),
        title: prompt.length > 20 ? prompt.substring(0, 20) + "..." : prompt,
        genre: "AI Generated",
        url: "#",
        duration: "2:34"
      };

      if (!isPremium) {
        const newCount = usageCount + 1;
        setUsageCount(newCount);
        
        // Update Supabase
        await supabase
          .from('profiles')
          .update({ free_generations_left: 3 - newCount })
          .eq('id', user.id);
      }
      
      setTracks([newTrack, ...tracks]);
      setIsGenerating(false);
      setPrompt("");
    }, 3000);
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-8 h-8 border-4 border-accent border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Navigation */}
      <nav className="flex items-center justify-between px-8 py-6 glass sticky top-0 z-50 m-4">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-gradient-premium rounded-xl flex items-center justify-center animate-pulse-glow">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>
          </div>
          <span className="text-2xl font-bold tracking-tighter">VibeAI</span>
        </div>
        
        <div className="flex items-center gap-6">
          {user ? (
            <>
              <div className="flex flex-col items-end">
                <span className="text-[10px] text-zinc-500 font-bold uppercase">{user.email}</span>
                <span className="text-xs text-zinc-400 uppercase tracking-widest font-semibold">
                  {isPremium ? "Premium" : "Free Credits"}
                </span>
                <div className="flex gap-1 mt-1">
                  {isPremium ? (
                    <div className="px-2 py-0.5 bg-accent/20 text-accent text-[10px] font-black rounded uppercase">Unlimited</div>
                  ) : (
                    [1, 2, 3].map((i) => (
                      <div 
                        key={i} 
                        className={`w-8 h-1.5 rounded-full transition-all duration-500 ${i <= (3 - usageCount) ? 'bg-accent' : 'bg-zinc-800'}`}
                      />
                    ))
                  )}
                </div>
              </div>
              <button 
                onClick={handleLogout}
                className="text-xs font-bold text-zinc-500 hover:text-white transition-colors"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link href="/auth" className="px-6 py-2.5 bg-white text-black rounded-full font-bold text-sm hover:scale-105 transition-transform active:scale-95">
              Get Started
            </Link>
          )}
          
          {!isPremium && (
            <button 
              onClick={() => openPaymentModal("manual")}
              className="px-5 py-2.5 bg-gradient-premium rounded-full font-bold text-sm hover:scale-105 transition-transform active:scale-95"
            >
              Go Premium
            </button>
          )}
        </div>
      </nav>

      <main className="flex-1 flex flex-col items-center px-4 py-12 max-w-5xl mx-auto w-full">
        {/* Hero Section */}
        <section className="text-center mb-16 space-y-4">
          <h1 className="text-5xl md:text-7xl font-black tracking-tight text-gradient-premium leading-tight">
            당신의 상상을 <br />음악으로 만드세요
          </h1>
          <p className="text-zinc-400 text-lg md:text-xl max-w-2xl mx-auto">
            원하는 음악의 분위기나 스타일을 설명해주세요. <br />
            VibeAI가 단 몇 초 만에 고품질 음원을 생성해드립니다.
          </p>
        </section>

        {/* Input Section */}
        <section className="w-full glass p-8 mb-16 relative overflow-hidden group">
          <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-primary/20 blur-[100px] rounded-full group-hover:bg-primary/30 transition-colors" />
          
          <div className="relative z-10 space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-zinc-400 uppercase tracking-widest">Describe your music</label>
              <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="예: '몽환적인 로파이 힙합, 비 오는 날 카페 분위기, 차분한 피아노 선율'"
                className="w-full bg-black/50 border border-zinc-800 rounded-2xl p-5 text-lg focus:outline-none focus:border-accent transition-colors min-h-[120px] resize-none"
              />
            </div>

            <button 
              onClick={handleGenerate}
              disabled={isGenerating || !prompt}
              className={`w-full py-5 rounded-2xl text-xl font-black transition-all ${
                isGenerating 
                ? 'bg-zinc-800 cursor-wait' 
                : 'bg-gradient-premium hover:shadow-[0_0_30px_rgba(138,43,226,0.4)] active:scale-[0.98]'
              }`}
            >
              {isGenerating ? (
                <div className="flex items-center justify-center gap-3">
                  <div className="w-6 h-6 border-4 border-white/20 border-t-white rounded-full animate-spin" />
                  <span>AI가 음악을 작곡 중입니다...</span>
                </div>
              ) : (
                "음악 생성하기"
              )}
            </button>
            
            {user && !isPremium && (
              <p className="text-center text-xs text-zinc-500">
                남은 무료 생성 횟수: <span className="text-accent font-bold">{Math.max(0, 3 - usageCount)}회</span>
              </p>
            )}
          </div>
        </section>

        {/* Generated Tracks */}
        {tracks.length > 0 && (
          <section className="w-full space-y-6">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <span className="w-8 h-8 bg-zinc-800 rounded-lg flex items-center justify-center text-sm">🎵</span>
              Your Studio
            </h2>
            <div className="grid gap-4">
              {tracks.map((track) => (
                <div key={track.id} className="glass p-5 flex items-center justify-between group hover:border-accent/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-zinc-800 rounded-xl flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:text-accent"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">{track.title}</h3>
                      <p className="text-sm text-zinc-500">{track.genre} • {track.duration}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button className="px-4 py-2 bg-zinc-800 rounded-lg text-sm font-bold hover:bg-zinc-700 transition-colors">Download</button>
                    <button className="px-4 py-2 bg-zinc-800 rounded-lg text-sm font-bold hover:bg-zinc-700 transition-colors">Share</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/80 backdrop-blur-sm" 
            onClick={() => setShowPaymentModal(false)}
          />
          <div className="glass max-w-md w-full p-8 relative z-10 border-accent/30 shadow-[0_0_50px_rgba(0,210,255,0.1)]">
            <div className="text-center space-y-6">
              <div className="w-20 h-20 bg-accent/20 rounded-full flex items-center justify-center mx-auto text-accent text-3xl animate-float">
                💎
              </div>
              <div className="space-y-2">
                <h2 className="text-3xl font-black">
                  {modalType === "limit" ? "무료 체험 종료!" : "프리미엄 업그레이드"}
                </h2>
                <p className="text-zinc-400">
                  {modalType === "limit" 
                    ? "3회의 무료 음악 생성을 모두 사용하셨습니다." 
                    : "지금 프리미엄으로 업그레이드하고"} <br />
                  <strong>무제한 고품질 음악 생성</strong>을 경험하세요.
                </p>
              </div>
              
              <div className="bg-zinc-900/50 rounded-2xl p-5 space-y-3 text-left">
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-accent">✓</span> 무제한 음악 생성
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-accent">✓</span> WAV 무손실 다운로드
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-accent">✓</span> 상업적 이용 권한 부여
                </div>
              </div>

              <div className="space-y-3">
                <button 
                  className="w-full py-4 bg-gradient-premium rounded-xl font-black text-lg shadow-lg hover:shadow-[0_0_30px_rgba(138,43,226,0.3)] transition-all active:scale-95"
                  onClick={handlePayment}
                >
                  월 100원에 시작하기
                </button>
                <button 
                  onClick={() => setShowPaymentModal(false)}
                  className="w-full py-4 bg-transparent border border-zinc-800 rounded-xl font-bold text-zinc-500 hover:bg-zinc-900 transition-colors"
                >
                  다음에 할게요
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="py-12 border-t border-zinc-900 text-center text-zinc-600 text-sm">
        <p>© 2024 VibeAI. All rights reserved.</p>
      </footer>
    </div>
  );
}
