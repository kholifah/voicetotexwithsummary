"use client";


import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { dataAccess, handleDataAccessError } from "@/lib/data-access";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import s from "@/app/styles/dashboard.module.css";
import h from "@/app/styles/settings.module.css";

type UserMeta = {
  username?: string;
  avatar_url?: string;
  [k: string]: any;
};

type Settings = {
  voiceLanguage: string;
  microphoneSensitivity: number;
  autoVoiceDetection: boolean;
  noiseFilter: boolean;

  aiModel: string;
  aiCreativity: number;
  autoSummarize: boolean;
  summarizeDelay: number;

  appTheme: "dark" | "light" | "auto";
  soundNotifications: boolean;
  saveHistory: boolean;
  historyRetention: number;

  groqApiKey: string;
};

const DEFAULTS: Settings = {
  voiceLanguage: "id-ID",
  microphoneSensitivity: 50,
  autoVoiceDetection: true,
  noiseFilter: true,

  aiModel: "llama-3.3-70b-versatile",
  aiCreativity: 30,
  autoSummarize: true,
  summarizeDelay: 2,

  appTheme: "dark",
  soundNotifications: true,
  saveHistory: true,
  historyRetention: 30,

  groqApiKey: "",
};

export default function SettingsPage() {
  const router = useRouter();

  // auth/session
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState<string>("");
  const [meta, setMeta] = useState<UserMeta>({});
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editingName, setEditingName] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);

  // form state
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [query, setQuery] = useState("");

  // status
  const [aiStatus, setAiStatus] = useState<"active" | "inactive">("active");
  const [micStatus, setMicStatus] = useState<"active" | "inactive">("inactive");
  const [storageText, setStorageText] = useState<string>("—");

  // toast
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // --- NEW: State for summary mode ---
  const [mode, setMode] = useState<string>("");
  const [modeStatus, setModeStatus] = useState<string>("");

  // --- NEW: Fetch current mode from Flask backend ---
  useEffect(() => {
    const fetchMode = async () => {
      try {
        const data = await dataAccess.api.get<{ mode: string }>('/get_summary_mode');
        if (data?.mode) {
          setMode(data.mode);
          setModeStatus("Mode saat ini: " + data.mode);
        } else {
          setModeStatus("Mode saat ini: (tidak diketahui)");
        }
      } catch (err) {
        setModeStatus("Gagal sambung ke server: " + handleDataAccessError(err));
      }
    };

    fetchMode();
  }, []);

  // load from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem("voiceToTextSettings");
      if (raw) {
        const merged = { ...DEFAULTS, ...JSON.parse(raw) };
        setSettings(merged);
      }
    } catch {
      // ignore
    }
  }, []);

  // system checks
  const checkMic = async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicStatus("active");
    } catch {
      setMicStatus("inactive");
    }
  };
  const checkAI = async () => {
    try {
      // Kalau kamu punya API health, ganti ke endpoint kamu:
      // const res = await fetch("/api/health");
      // setAiStatus(res.ok ? "active" : "inactive");
      // Untuk sekarang, kita coba ping root (akan gagal di dev → jadi "inactive")
      const res = await fetch("/", { method: "HEAD" });
      setAiStatus(res.ok ? "active" : "inactive");
    } catch {
      setAiStatus("inactive");
    }
  };
  const checkStorage = async () => {
    // Estimasi storage (tidak semua browser support)
    const anyNav = navigator as any;
    if (anyNav?.storage?.estimate) {
      const est = await anyNav.storage.estimate();
      const used = ((est.usage || 0) / 1024 / 1024).toFixed(1);
      const quota = ((est.quota || 0) / 1024 / 1024).toFixed(1);
      setStorageText(`${used}MB / ${quota}MB`);
    } else {
      setStorageText("Tidak tersedia");
    }
  };

  useEffect(() => {
    checkMic();
    checkAI();
    checkStorage();
    const id = setInterval(() => {
      checkAI();
      checkStorage();
    }, 30000);
    return () => clearInterval(id);
  }, []);

  // auth session management
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const session = await dataAccess.supabase.auth.getSession();
        if (!mounted) return;

        if (!session) {
          router.replace("/login");
          return;
        }
        setEmail(session.user.email || "");
        const userMeta = (session.user.user_metadata as UserMeta) || {};
        setMeta(userMeta);
        setEditingName(userMeta.username || "");
        setLoading(false);
      } catch (err) {
        console.error("Auth error:", err);
        router.replace("/login");
      }
    })();

    const { data: { subscription } } = dataAccess.supabase.auth.onAuthStateChange((_e, sess) => {
      if (!sess) router.replace("/login");
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router]);

  // handlers
  const save = () => {
    localStorage.setItem("voiceToTextSettings", JSON.stringify(settings));
    showToast("Pengaturan berhasil disimpan!", "success");
  };
  const reset = () => {
    if (confirm("Reset semua pengaturan ke default?")) {
      localStorage.removeItem("voiceToTextSettings");
      setSettings(DEFAULTS);
      showToast("Pengaturan telah direset ke default.", "success");
    }
  };

  const onLogout = async () => {
    try {
      await dataAccess.supabase.auth.signOut();
      router.replace("/login");
    } catch (err) {
      console.error("Logout error:", err);
      router.replace("/login");
    }
  };

  const handleSaveName = async () => {
    if (!editingName.trim()) {
      showToast("Nama tidak boleh kosong", "error");
      return;
    }

    setIsSaving(true);
    try {
      const session = await dataAccess.supabase.auth.getSession();
      if (session) {
        // Update user metadata di Supabase Auth
        await dataAccess.supabase.auth.updateUser({
          data: { ...session.user.user_metadata, username: editingName.trim() },
        });

        // Update table profiles di Supabase
        await dataAccess.supabase.db.update(
          "profiles",
          { full_name: editingName.trim() },
          { id: session.user.id }
        );

        // Update local state
        setMeta((prev) => ({ ...prev, username: editingName.trim() }));
        showToast("Nama berhasil diperbarui!", "success");
        setShowProfileModal(false);
      }
    } catch (err) {
      showToast("Gagal menyimpan nama: " + handleDataAccessError(err), "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm("Apakah Anda yakin ingin menghapus akun? Tindakan ini tidak dapat dibatalkan.")) return;
    if (!confirm("Ketik 'HAPUS' untuk konfirmasi (hanya untuk keamanan): HAPUS")) return;

    try {
      // Get current user
      const user = await dataAccess.supabase.auth.getUser();
      if (!user) throw new Error("User tidak ditemukan");

      // Admin delete requires server action, skip client-side delete
      showToast("Silakan hubungi admin untuk menghapus akun", "error");
    } catch (err) {
      showToast("Gagal menghapus akun: " + handleDataAccessError(err), "error");
    }
  };

  const toggleProfileDropdown = () => {
    setShowProfileDropdown(!showProfileDropdown);
  };

  const closeProfileDropdown = () => {
    setShowProfileDropdown(false);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showProfileDropdown) {
        const target = event.target as Element;
        if (!target.closest(`.${s.avatar}`)) {
          setShowProfileDropdown(false);
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showProfileDropdown]);

  // --- NEW: Handler to submit summary mode ---
  const handleModeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModeStatus("Menyimpan...");

    try {
      const data = await dataAccess.api.post<{ mode: string }>('/set_summary_mode', { mode });

      if (data?.mode) {
        setModeStatus("Mode tersimpan: " + data.mode);
        showToast("Mode ringkasan berhasil disimpan!", "success");
      } else {
        setModeStatus("Tersimpan (respons server tidak terduga)");
      }
    } catch (err) {
      const errMsg = handleDataAccessError(err);
      setModeStatus("Gagal menyimpan: " + errMsg);
      showToast("Gagal menyimpan mode: " + errMsg, "error");
    }
  };


  // derived values
  const username = meta.username || email.split("@")[0] || "User";
  const avatar = meta.avatar_url || "https://i.pravatar.cc/64?img=12";
  const role = meta.summary_mode === "dokter_hewan" ? "Veterinarian" : meta.summary_mode === "patologi" ? "Pathologist" : "User";

  const onRange = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setSettings((prev) => ({ ...prev, [k]: Number(e.target.value) }));

  const onCheck = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setSettings((prev) => ({ ...prev, [k]: e.target.checked }));

  const onText = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setSettings((prev) => ({ ...prev, [k]: e.target.value }));

  // search filter sections
  const matchesQuery = (text: string) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return text.toLowerCase().includes(q);
  };

  // Determine which sections to show based on search query
  const shouldShowSystemStatus = matchesQuery("system status") || matchesQuery("koneksi") || matchesQuery("ai") || matchesQuery("mikrofon");
  const shouldShowAccount = matchesQuery("account") || matchesQuery("akun") || matchesQuery("hapus");
  const shouldShowMode = matchesQuery("mode") || matchesQuery("ringkasan") || matchesQuery("summary");

  if (loading) {
    return (
      <div className={s.app}>
        <main className={s.content}>
          <div className={s.card}>Loading settings...</div>
        </main>
      </div>
    );
  }

  return (
    <div className={s.app}>
      {/* SIDEBAR */}
      <aside className={s.sidebar}>
        <div className={s.sbInner}>
          <div className={s.brand}>
            <Image src="/logo_neurabot.jpg" alt="Logo Neurabot" width={36} height={36} className={s.brandImg} />
            <div className={s.brandName}>Neurabot</div>
          </div>

          <nav className={s.nav} aria-label="Sidebar">
            <a className={s.navItem} href="/dashboard">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                <polyline points="9,22 9,12 15,12 15,22"></polyline>
              </svg>
              <span>Dashboard</span>
            </a>
            <a className={s.navItem} href="/history">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12,6 12,12 16,14"></polyline>
              </svg>
              <span>History</span>
            </a>
            <a className={`${s.navItem} ${s.active}`} href="/settings">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1 1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
              <span>Settings</span>
            </a>
          </nav>

          <div className={s.sbFooter}>
            <div style={{ opacity: 0.6 }}>© 2025 Neurabot</div>
          </div>
        </div>
      </aside>

      {/* TOPBAR */}
      <header className={s.topbar}>
        <div className={s.tbWrap}>
          <div className={s.leftGroup}>
            <div className={s.search} role="search">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
              </svg>
              <input
                type="search"
                placeholder="Search settings..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search settings"
              />
            </div>
          </div>

          <div className={s.rightGroup}>
            <div className={s.avatar} onClick={toggleProfileDropdown}>
              <div className={s.avatarInitial}>{username.charAt(0).toUpperCase()}</div>
              <div className={s.meta}>
                <div className={s.name}>{username}</div>
              </div>
              
              {showProfileDropdown && (
                <div className={s.profileDropdown}>
                  <button className={s.dropdownItem} onClick={() => { setShowProfileModal(true); setShowProfileDropdown(false); }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                    Profile
                  </button>
                  <button className={s.dropdownItem} onClick={onLogout}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                      <polyline points="16,17 21,12 16,7"></polyline>
                      <line x1="21" y1="12" x2="9" y2="12"></line>
                    </svg>
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* CONTENT */}
      <main className={s.content}>
        <div className="max-w-2xl mx-auto py-8">
          <Card className="p-6 mb-8">
            <h2 className="text-xl font-bold mb-4">Settings</h2>
            {/* System Status */}
            {shouldShowSystemStatus && (
              <section className="mb-6">
                <h3 className="font-semibold mb-2">System Status</h3>
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">Koneksi AI</div>
                      <div className="text-xs text-muted-foreground">Status koneksi ke layanan AI</div>
                    </div>
                    <span className={cn("flex items-center gap-2 px-3 py-1 rounded text-xs font-medium", aiStatus === "active" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700") }>
                      <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><circle cx="12" cy="12" r="10" /></svg>
                      {aiStatus === "active" ? "Terhubung" : "Terputus"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">Mikrofon</div>
                      <div className="text-xs text-muted-foreground">Status akses mikrofon</div>
                    </div>
                    <span className={cn("flex items-center gap-2 px-3 py-1 rounded text-xs font-medium", micStatus === "active" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700") }>
                      <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><circle cx="12" cy="12" r="10" /></svg>
                      {micStatus === "active" ? "Tersedia" : "Tidak Tersedia"}
                    </span>
                  </div>
                </div>
              </section>
            )}
            {/* Account Settings */}
            {shouldShowAccount && (
              <section className="mb-6">
                <h3 className="font-semibold mb-2">Akun</h3>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Hapus Akun</div>
                    <div className="text-xs text-muted-foreground">Hapus akun Anda secara permanen. Tindakan ini tidak dapat dibatalkan.</div>
                  </div>
                  <Button variant="destructive" onClick={handleDeleteAccount}>Hapus Akun</Button>
                </div>
              </section>
            )}
          </Card>
        </div>
      </main>

      {/* Toast */}
      {toast && (
        <div className={cn(
          "fixed top-6 left-1/2 z-50 px-6 py-3 rounded-md shadow-lg text-sm font-medium",
          toast.type === "success" ? "bg-green-600 text-white" : "bg-destructive text-white"
        )}>
          {toast.msg}
        </div>
      )}

      {/* Profile Modal */}
      <Dialog open={showProfileModal} onOpenChange={setShowProfileModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Profile</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-5 py-4">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center text-2xl font-bold mb-2">{editingName.charAt(0).toUpperCase()}</div>
            <div className="w-full space-y-5">
              <div>
                <label className="block text-sm font-semibold mb-1">Nama</label>
                <Input
                  type="text"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  disabled={isSaving}
                  className="text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Email</label>
                <div className="text-base text-muted-foreground">{email}</div>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Role</label>
                <div className="text-base text-muted-foreground">{role}</div>
              </div>
            </div>
          </div>
          <DialogFooter className="flex gap-3 justify-end mt-2">
            <DialogClose asChild>
              <Button variant="outline" type="button" disabled={isSaving} onClick={() => setShowProfileModal(false)}>
                Batal
              </Button>
            </DialogClose>
            <Button onClick={handleSaveName} disabled={isSaving} type="button" className="font-semibold">
              {isSaving ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}