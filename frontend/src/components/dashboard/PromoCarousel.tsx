import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function PromoCarousel() {
  // TODO: Replace with props and data from parent
  return (
    <section className="mb-8">
      <h2 className="text-xl font-bold mb-4">Kenali Aplikasi</h2>
      <div className="flex items-center gap-4">
        <Button variant="outline" className="w-10 h-10 p-0 flex items-center justify-center" aria-label="Prev">
          ◀
        </Button>
        <div className="flex-1 flex justify-center">
          <Card className="overflow-hidden w-full max-w-2xl">
            <div className="flex items-center justify-center h-48 text-5xl">🎙️</div>
            <div className="py-4 px-4">
              <h3 className="font-semibold text-lg mb-2">Transkrip Cepat</h3>
              <p className="text-muted-foreground text-sm">Konversi ucapan menjadi teks secara otomatis.</p>
            </div>
          </Card>
        </div>
        <Button variant="outline" className="w-10 h-10 p-0 flex items-center justify-center" aria-label="Next">
          ▶
        </Button>
      </div>
      <div className="flex justify-center gap-2 mt-2">
        <button className="w-3 h-3 rounded-full bg-primary" aria-label="Slide 1" />
        <button className="w-3 h-3 rounded-full bg-muted border border-border" aria-label="Slide 2" />
        <button className="w-3 h-3 rounded-full bg-muted border border-border" aria-label="Slide 3" />
      </div>
    </section>
  );
}
