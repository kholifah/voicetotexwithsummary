import React from "react";

export default function LiveAnalysisSkeleton({ loading, summary }: { loading: boolean; summary?: string }) {
  return (
    <div className="bg-card rounded-lg p-4 min-h-[60px]">
      {loading ? (
        <div className="animate-pulse h-5 bg-muted rounded w-2/3 mb-2" />
      ) : summary ? (
        <div className="text-base text-foreground">{summary}</div>
      ) : (
        <span className="text-muted-foreground">Belum ada ringkasan...</span>
      )}
    </div>
  );
}
