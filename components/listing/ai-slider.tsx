"use client";

import { Bot, User, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

interface AISliderProps {
  value: number;
  onChange: (value: number) => void;
}

function getMode(value: number) {
  if (value <= 20) return { label: "100% Human", icon: User, color: "text-foreground" };
  if (value >= 80) return { label: "100% AI", icon: Bot, color: "text-primary" };
  return { label: "AI + Human Hybrid", icon: Zap, color: "text-amber-500" };
}

export function AISlider({ value, onChange }: AISliderProps) {
  const mode = getMode(value);
  const ModeIcon = mode.icon;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Delivery Mode
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
            mode.color
          )}
        >
          <ModeIcon className="h-3.5 w-3.5" />
          {mode.label}
        </span>
      </div>

      {/* Track */}
      <div className="relative">
        <div className="relative h-2 w-full rounded-full bg-secondary">
          {/* Filled track */}
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-all duration-150"
            style={{
              width: `${value}%`,
              background:
                value <= 20
                  ? "hsl(var(--foreground))"
                  : value >= 80
                    ? "hsl(var(--primary))"
                    : "hsl(43, 96%, 56%)",
            }}
          />
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 h-2 w-full cursor-pointer appearance-none bg-transparent [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-background [&::-moz-range-thumb]:bg-foreground [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-background [&::-webkit-slider-thumb]:bg-foreground [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:appearance-none"
        />
      </div>

      {/* Labels */}
      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <User className="h-3 w-3" /> Human
        </span>
        <span className="flex items-center gap-1">
          <Zap className="h-3 w-3" /> Hybrid
        </span>
        <span className="flex items-center gap-1">
          <Bot className="h-3 w-3" /> AI
        </span>
      </div>
    </div>
  );
}
