import React from "react";

export default function ChatBubble({
  text,
  sender,
  isLatest = false,
  isTyping = false,
}: {
  text: string;
  sender: "doctor" | "ai";
  isLatest?: boolean;
  isTyping?: boolean;
}) {
  return (
    <div className={`flex ${sender === "doctor" ? "justify-end" : "justify-start"} mb-2`}>
      <div
        className={`max-w-[75%] px-4 py-2 rounded-2xl text-sm shadow-sm relative whitespace-pre-line
          ${sender === "doctor"
            ? "bg-blue-500 text-white rounded-br-md"
            : "bg-gray-100 text-gray-900 rounded-bl-md"}
        `}
      >
        {text}
        {isLatest && isTyping && (
          <span className="ml-1 inline-block w-3 h-3 align-middle animate-pulse bg-white rounded-full" />
        )}
      </div>
    </div>
  );
}
