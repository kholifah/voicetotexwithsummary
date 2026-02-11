"use client";

import React from "react";
import { useListeningSession } from "@/hooks/useListeningSession";
import { Button } from "@/components/ui/button";

export default function SessionControls() {
  const { listening, toggleListening } = useListeningSession();
  return (
    <div className="flex justify-end items-center p-4 border-t gap-2">
      <Button
        variant={listening ? "destructive" : "default"}
        aria-pressed={listening}
        onClick={toggleListening}
      >
        {listening ? "End Session" : "Start Listening"}
      </Button>
    </div>
  );
}
