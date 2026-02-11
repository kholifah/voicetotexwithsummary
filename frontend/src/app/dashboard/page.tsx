"use client";

import { useEffect, useState, useMemo } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import VoicePanel from "@/app/components/VoicePanel";
import { dataAccess, handleDataAccessError } from "@/lib/data-access"; // <-- Use this

type UserMeta = {
  username?: string;
  avatar_url?: string;
  [k: string]: any;
};

type RecentSummary = {
  id: string;
  title: string;
  description: string;
  time: string;
  created_at: string;
};

const formatRelativeTime = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const secondsDiff = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (secondsDiff < 60) return "Baru saja";
  const minutesDiff = Math.floor(secondsDiff / 60);
  if (minutesDiff < 60) return `${minutesDiff} menit yang lalu`;
  const hoursDiff = Math.floor(minutesDiff / 60);
  if (hoursDiff < 24) return `${hoursDiff} jam yang lalu`;
  const daysDiff = Math.floor(hoursDiff / 24);
  if (daysDiff < 7) return `${daysDiff} hari yang lalu`;

  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export default function Dashboard() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState<string>("");
  const [meta, setMeta] = useState<UserMeta>({});
  const [editingName, setEditingName] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);

  const [listening, setListening] = useState(false);
  const [micSessions, setMicSessions] = useState(0);

  const handleStartListening = async () => {
    setListening(true);
    const newCount = micSessions + 1;
    setMicSessions(newCount);
    try {
      const session = await dataAccess.supabase.auth.getSession();
      if (session?.user) {
        await dataAccess.supabase.auth.updateUser({
          data: { ...session.user.user_metadata, mic_sessions: newCount },
        });
      }
    } catch (err) {
      alert("Gagal update mic_sessions: " + handleDataAccessError(err));
    }
  };

  const handleStopListening = () => {
    setListening(false);
  };

  const handleSessionSaved = async () => {
    await fetchSummariesAndStats();
    setListening(false);
  };

  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const [stats, setStats] = useState({ totalWords: 0, totalSummaries: 0 });
  const [recentSummaries, setRecentSummaries] = useState<RecentSummary[]>([]);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const SLIDES = [
    { title: "Transkrip Cepat", text: "Konversi ucapan menjadi teks secara otomatis.", img: "/transcript-slide.png" },
    { title: "Ringkasan Pintar", text: "Ringkasan singkat dari hasil transkrip.", img: "/summary-slide.png" },
    { title: "Simpan & Kelola", text: "Akses riwayat rekaman dan ringkasan Anda kapan saja.", img: "/save-slide.png" },
  ];

  const fetchSummariesAndStats = async () => {
    try {
      const session = await dataAccess.supabase.auth.getSession();
      if (!session?.user) {
        router.replace("/login");
        return;
      }
      setEmail(session.user.email || "");
      const userMeta = (session.user.user_metadata as UserMeta) || {};
      setMeta(userMeta);
      setEditingName(userMeta.username || "");
      setMicSessions(userMeta.mic_sessions || 0);

      try {
        const histories = await dataAccess.supabase.db.get("histories", {
          select: "original_text, summary_result",
          eq: { user_id: session.user.id },
        });
        if (histories && Array.isArray(histories)) {
          let totalWords = 0;
          let totalSummaries = 0;
          histories.forEach((h: any) => {
            if (h.original_text) totalWords += String(h.original_text).split(/\s+/).filter(Boolean).length;
            if (h.summary_result) totalSummaries += 1;
          });
          setStats({ totalWords, totalSummaries });
        }
      } catch (e) {
        console.warn("Could not fetch histories for stats", handleDataAccessError(e));
      }

      // try {
      //   const histories = await dataAccess.supabase.db.get("histories", {
      //     select: "id, original_text, summary_result, created_at",
      //     eq: { user_id: session.user.id },
      //     order: { created_at: "desc" },
      //     limit: 5,
      //   });
      //   if (histories && Array.isArray(histories)) {
      //     const summaries: RecentSummary[] = histories
      //       .filter((h: any) => h.summary_result)
      //       .map((h: any) => {
      //         const date = new Date(h.created_at);
      //         const formattedDate = date.toLocaleDateString('id-ID', {
      //           day: 'numeric',
      //           month: 'numeric',
      //           year: 'numeric'
      //         });
      //         const formattedTime = date.toLocaleTimeString('id-ID', {
      //           hour: '2-digit',
      //           minute: '2-digit',
      //           hour12: false
      //         });
      //         const sessionTitle = `Session ${formattedDate}, ${formattedTime}`;
      //         return {
      //           id: h.id,
      //           title: sessionTitle,
      //           description: h.summary_result,
      //           time: formatRelativeTime(h.created_at),
      //           created_at: h.created_at,
      //         };
      //       });
      //     setRecentSummaries(summaries);
      //   }
      // } catch (e) {
      //   console.warn("Could not fetch recent summaries", handleDataAccessError(e));
      // }
      try {
        const histories = await dataAccess.supabase.db.get("histories", {
          select: "id, original_text, summary_result, created_at",
          eq: { user_id: session.user.id },
          order: { column: "created_at", ascending: false }, // <-- FIXED
          limit: 5,
        });
        if (histories && Array.isArray(histories)) {
          const summaries: RecentSummary[] = histories
            .filter((h: any) => h.summary_result)
            .map((h: any) => {
              const date = new Date(h.created_at);
              const formattedDate = date.toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'numeric',
                year: 'numeric'
              });
              const formattedTime = date.toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
              });
              const sessionTitle = `Session ${formattedDate}, ${formattedTime}`;
              return {
                id: h.id,
                title: sessionTitle,
                description: h.summary_result,
                time: formatRelativeTime(h.created_at),
                created_at: h.created_at,
              };
            });
          setRecentSummaries(summaries);
        }
      } catch (e) {
        console.warn("Could not fetch recent summaries", handleDataAccessError(e));
      }
      setLoading(false);
    } catch (err) {
      setLoading(false);
      alert("Gagal memuat dashboard: " + handleDataAccessError(err));
    }
  };

  useEffect(() => {
    fetchSummariesAndStats();
    const unsub = dataAccess.supabase.auth.onAuthStateChange((_e: any, sess: any) => {
      if (!sess) router.replace("/login");
    });
    return () => {
      if (unsub?.subscription?.unsubscribe) unsub.subscription.unsubscribe();
    };
    // eslint-disable-next-line
  }, [router]);

  const onLogout = async () => {
    try {
      await dataAccess.supabase.auth.signOut();
      router.replace("/login");
    } catch (err) {
      alert("Gagal logout: " + handleDataAccessError(err));
    }
  };

  const filteredSummaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return recentSummaries;
    return recentSummaries.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.time.toLowerCase().includes(q)
    );
  }, [recentSummaries, searchQuery]);

  const handleSaveName = async () => {
    if (!editingName.trim()) {
      alert("Nama tidak boleh kosong");
      return;
    }

    setIsSaving(true);
    try {
      const session = await dataAccess.supabase.auth.getSession();
      if (session?.user) {
        await dataAccess.supabase.auth.updateUser({
          data: { ...session.user.user_metadata, username: editingName.trim() },
        });

        await dataAccess.supabase.db.update("profiles", { full_name: editingName.trim() }, {
          eq: { id: session.user.id }
        });

        setMeta((prev) => ({ ...prev, username: editingName.trim() }));
        setShowProfileModal(false);
      }
    } catch (e) {
      alert("Terjadi kesalahan saat menyimpan nama: " + handleDataAccessError(e));
    } finally {
      setIsSaving(false);
    }
  };

  const toggleProfileDropdown = () => {
    setShowProfileDropdown(!showProfileDropdown);
  };

  const closeProfileDropdown = () => {
    setShowProfileDropdown(false);
  };

  const username = meta.username || "Faisal";
  const avatar   = meta.avatar_url || "https://i.pravatar.cc/64?img=12";
  const role     = meta.summary_mode === "dokter_hewan" ? "Veterinarian" : meta.summary_mode === "patologi" ? "Pathologist" : "User";

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md mx-auto">
          <div className="py-12 text-center text-muted-foreground text-lg">Memuat dashboard…</div>
        </Card>
      </div>
    );
  }

  // ...existing JSX unchanged...
  return (
    <div className="min-h-screen bg-background flex">
      {/* SIDEBAR */}
      <aside className="hidden md:flex flex-col w-64 bg-card border-r border-border py-6 px-4">
        <div className="flex flex-col gap-6 h-full justify-between">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <Image src="/logo_neurabot.jpg" alt="Logo Neurabot" width={40} height={40} className="rounded-lg" />
              <span className="font-bold text-lg tracking-tight">Neurabot</span>
            </div>
            <nav className="flex flex-col gap-2" aria-label="Sidebar">
              <a href="/dashboard" className={cn("flex items-center gap-2 px-3 py-2 rounded-md font-medium transition-colors", "bg-muted text-primary")}> {/* active */}
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9,22 9,12 15,12 15,22"></polyline></svg>
                <span>Dashboard</span>
              </a>
              <a href="/history" className="flex items-center gap-2 px-3 py-2 rounded-md font-medium transition-colors hover:bg-muted">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12,6 12,12 16,14"></polyline></svg>
                <span>History</span>
              </a>
              <a href="/settings" className="flex items-center gap-2 px-3 py-2 rounded-md font-medium transition-colors hover:bg-muted">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1 1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                <span>Settings</span>
              </a>
            </nav>
          </div>
          <div className="text-xs text-muted-foreground text-center">© 2025 Neurabot</div>
        </div>
      </aside>
      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col">
        {/* TOPBAR */}
        <header className="w-full border-b border-border bg-background px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <form className="flex items-center gap-2" role="search" onSubmit={e => e.preventDefault()}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.35-4.35"></path></svg>
              <Input
                type="search"
                placeholder="Search recent summaries..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                aria-label="Search recent summaries"
                className="w-64"
              />
            </form>
          </div>
          <div className="flex items-center gap-4">
            {!listening ? (
              <Button variant="default" onClick={handleStartListening} className="flex items-center gap-2">
                <span className="rounded-full w-2 h-2 bg-green-500"></span>
                <span>Start Listening</span>
              </Button>
            ) : (
              <Button variant="destructive" onClick={handleStopListening} className="flex items-center gap-2">
                <span className="rounded-full w-2 h-2 bg-red-500"></span>
                <span>Close Panel</span>
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-full px-2 py-1 bg-muted hover:bg-muted/80 focus:outline-none">
                  <span className="w-8 h-8 flex items-center justify-center rounded-full bg-primary text-white font-bold text-lg">{username.charAt(0).toUpperCase()}</span>
                  <span className="flex flex-col items-start">
                    <span className="font-medium text-sm">{username}</span>
                    <span className="text-xs text-muted-foreground">{role}</span>
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setShowProfileModal(true)}>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onLogout}>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16,17 21,12 16,7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        {/* MAIN DASHBOARD */}
        <main className="flex-1 px-4 py-6">
          {/* Dashboard Cards */}
          {!listening && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <Card>
                <div className="flex items-center gap-2 px-4 pt-4">
                  <span className="text-2xl">🎤</span>
                  <span className="font-semibold">Mic Sessions</span>
                </div>
                <div className="px-4 pb-4">
                  <div className="text-3xl font-bold">{micSessions}</div>
                  <div className="text-xs text-muted-foreground mt-2">Jumlah kali panel mikrofon dibuka</div>
                </div>
              </Card>
              <Card>
                <div className="flex items-center gap-2 px-4 pt-4">
                  <span className="text-2xl">📝</span>
                  <span className="font-semibold">Words Transcribed</span>
                </div>
                <div className="px-4 pb-4">
                  <div className="text-3xl font-bold">{stats.totalWords.toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground mt-2">Total kata dari semua transkrip</div>
                </div>
              </Card>
              <Card>
                <div className="flex items-center gap-2 px-4 pt-4">
                  <span className="text-2xl">✨</span>
                  <span className="font-semibold">Summaries Created</span>
                </div>
                <div className="px-4 pb-4">
                  <div className="text-3xl font-bold">{stats.totalSummaries}</div>
                  <div className="text-xs text-muted-foreground mt-2">Jumlah ringkasan yang tersimpan</div>
                </div>
              </Card>
            </div>
          )}
          {/* Carousel / Promo Slides */}
          {!listening && (
            <section className="mb-8">
              <h2 className="text-xl font-bold mb-4">Kenali Aplikasi</h2>
              <div className="flex items-center gap-4">
                <Button variant="outline" className="w-10 h-10 p-0 flex items-center justify-center" onClick={() => setCarouselIndex((i) => (i - 1 + SLIDES.length) % SLIDES.length)} aria-label="Prev">
                  ◀
                </Button>
                <div className="flex-1 flex justify-center">
                  {SLIDES.map((slide, idx) => (
                    <div key={idx} className={cn("transition-all duration-300", idx === carouselIndex ? "block" : "hidden", "w-full max-w-2xl")}> 
                      <Card className="overflow-hidden">
                        {slide.img ? (
                          <Image src={slide.img} alt={slide.title} width={1000} height={380} className="w-full h-48 object-cover rounded-t-lg" />
                        ) : (
                          <div className="flex items-center justify-center h-48 text-5xl">{idx === 0 ? '🎙️' : idx === 1 ? '🧾' : '📂'}</div>
                        )}
                        <div className="py-4 px-4">
                          <h3 className="font-semibold text-lg mb-2">{slide.title}</h3>
                          <p className="text-muted-foreground text-sm">{slide.text}</p>
                        </div>
                      </Card>
                    </div>
                  ))}
                </div>
                <Button variant="outline" className="w-10 h-10 p-0 flex items-center justify-center" onClick={() => setCarouselIndex((i) => (i + 1) % SLIDES.length)} aria-label="Next">
                  ▶
                </Button>
              </div>
              <div className="flex justify-center gap-2 mt-2">
                {SLIDES.map((_, idx) => (
                  <button key={idx} className={cn("w-3 h-3 rounded-full", idx === carouselIndex ? "bg-primary" : "bg-muted border border-border") } onClick={() => setCarouselIndex(idx)} aria-label={`Slide ${idx+1}`} />
                ))}
              </div>
            </section>
          )}
          {/* Recent Summaries Section */}
          {!listening && recentSummaries.length > 0 && (
            <section className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="flex items-center gap-2 text-xl font-bold">
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12,6 12,12 16,14"></polyline>
                  </svg>
                  Ringkasan Terbaru
                </h2>
                <a href="/history" className="text-primary text-sm font-medium hover:underline">Lihat Semua →</a>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredSummaries.length === 0 ? (
                  <Card className="col-span-full text-center py-10 text-muted-foreground">{searchQuery ? "Tidak ada ringkasan yang cocok dengan pencarian." : "Belum ada ringkasan terbaru."}</Card>
                ) : (
                  filteredSummaries.map((summary) => (
                    <a key={summary.id} href={`/detail/${summary.id}`} className="block">
                      <Card className="h-full hover:shadow-lg transition-shadow">
                        <div className="flex items-center gap-2 px-4 pt-4">
                          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                            <polyline points="9,22 9,12 15,12 15,22"></polyline>
                          </svg>
                          <span className="font-semibold text-base">{summary.title}</span>
                        </div>
                        <div className="px-4 pb-4">
                          <p className="mb-2 text-sm line-clamp-3">{summary.description}</p>
                          <p className="text-xs text-muted-foreground">{summary.time}</p>
                        </div>
                      </Card>
                    </a>
                  ))
                )}
              </div>
            </section>
          )}
          {/* Voice Panel */}
          {listening && (
            <div className="flex items-center justify-center min-h-[400px]">
              <VoicePanel onSessionSaved={handleSessionSaved} />
            </div>
          )}
        </main>
        {/* Profile Modal (Dialog) */}
        <Dialog open={showProfileModal} onOpenChange={setShowProfileModal}>
          <DialogContent className="max-w-md mx-auto">
            <DialogHeader>
              <h2 className="text-lg font-bold">Profile</h2>
            </DialogHeader>
            <div className="flex items-center gap-4 mb-4">
              <span className="w-12 h-12 flex items-center justify-center rounded-full bg-primary text-white font-bold text-2xl">{editingName.charAt(0).toUpperCase()}</span>
              <div className="flex-1">
                <div className="mb-2">
                  <label className="block text-sm font-medium mb-1">Nama</label>
                  <Input
                    type="text"
                    value={editingName}
                    onChange={e => setEditingName(e.target.value)}
                    disabled={isSaving}
                  />
                </div>
                <div className="mb-2">
                  <label className="block text-sm font-medium mb-1">Email</label>
                  <div className="text-sm text-muted-foreground">{email}</div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Role</label>
                  <div className="text-sm text-muted-foreground">{role}</div>
                </div>
              </div>
            </div>
            <DialogFooter className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowProfileModal(false)} disabled={isSaving}>Batal</Button>
              <Button onClick={handleSaveName} disabled={isSaving}>{isSaving ? "Menyimpan..." : "Simpan"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}