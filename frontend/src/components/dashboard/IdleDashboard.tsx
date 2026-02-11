
import StatsCards from "./StatsCards";
import PromoCarousel from "./PromoCarousel";
import RecentSummaries from "./RecentSummaries";
import { Button } from "@/components/ui/button";
import { useListeningSessionContext } from "@/context/ListeningSessionContext";

export default function IdleDashboard() {
  const { startListening } = useListeningSessionContext();
  return (
    <div className="flex flex-col items-center justify-center h-full w-full">
      <StatsCards />
      <PromoCarousel />
      <RecentSummaries />
      <Button className="mt-8" onClick={startListening}>
        Start Listening
      </Button>
    </div>
  );
}
