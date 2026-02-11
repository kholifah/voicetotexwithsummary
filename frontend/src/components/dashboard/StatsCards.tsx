import { Card } from "@/components/ui/card";

export default function StatsCards() {
  // TODO: Replace with props and data from useDashboardStats hook
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
      <Card>
        <div className="flex items-center gap-2 px-4 pt-4">
          <span className="text-2xl">🎤</span>
          <span className="font-semibold">Mic Sessions</span>
        </div>
        <div className="px-4 pb-4">
          <div className="text-3xl font-bold">0</div>
          <div className="text-xs text-muted-foreground mt-2">Jumlah kali panel mikrofon dibuka</div>
        </div>
      </Card>
      <Card>
        <div className="flex items-center gap-2 px-4 pt-4">
          <span className="text-2xl">📝</span>
          <span className="font-semibold">Words Transcribed</span>
        </div>
        <div className="px-4 pb-4">
          <div className="text-3xl font-bold">0</div>
          <div className="text-xs text-muted-foreground mt-2">Total kata dari semua transkrip</div>
        </div>
      </Card>
      <Card>
        <div className="flex items-center gap-2 px-4 pt-4">
          <span className="text-2xl">✨</span>
          <span className="font-semibold">Summaries Created</span>
        </div>
        <div className="px-4 pb-4">
          <div className="text-3xl font-bold">0</div>
          <div className="text-xs text-muted-foreground mt-2">Jumlah ringkasan yang tersimpan</div>
        </div>
      </Card>
    </div>
  );
}
