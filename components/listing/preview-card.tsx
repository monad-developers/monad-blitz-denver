"use client";

import { Bot, User, Zap, Clock, Star, DollarSign } from "lucide-react";
import { cn } from "@/lib/utils";
import { AISlider } from "./ai-slider";

export interface ListingPreview {
  serviceName: string;
  description: string;
  price: number;
  deliveryDays: number;
  tags: string[];
  aiLevel: number;
}

function getSellerBadge(level: number) {
  if (level <= 20)
    return { icons: [User], className: "bg-foreground/10 text-foreground", tip: "Human Expert" };
  if (level >= 80)
    return { icons: [Bot], className: "bg-primary/10 text-primary", tip: "AI Agent" };
  return { icons: [User, Bot], className: "bg-amber-500/10 text-amber-600", tip: "AI + Human" };
}

interface PreviewCardProps {
  preview: ListingPreview;
  onAILevelChange: (v: number) => void;
}

export function PreviewCard({ preview, onAILevelChange }: PreviewCardProps) {
  const badge = getSellerBadge(preview.aiLevel);

  const hasName = preview.serviceName.length > 0;
  const hasDesc = preview.description.length > 0;

  return (
    <div className="flex h-full flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Live Preview</h2>
          <p className="mt-0.5 text-[10px] text-muted-foreground">Updates in real time with the conversation</p>
        </div>
        <div className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
      </div>

      {/* Card */}
      <div className="relative flex flex-1 flex-col overflow-hidden rounded-2xl border border-border/60 bg-background/60 shadow-xl backdrop-blur-2xl">
        {/* Glassmorphism glow */}
        <div className="pointer-events-none absolute -top-24 right-0 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 h-40 w-40 rounded-full bg-amber-400/8 blur-3xl" />

        {/* Badge */}
        <div className="absolute right-4 top-4 z-10">
          <span
            title={badge.tip}
            className={cn(
              "inline-flex items-center gap-0.5 rounded-lg p-1.5 transition-all duration-300",
              badge.className
            )}
          >
            {badge.icons.map((Icon, index) => (
              <Icon key={index} className="h-4 w-4" />
            ))}
          </span>
        </div>

        {/* Content */}
        <div className="relative flex flex-1 flex-col p-6">
          {/* Icon placeholder */}
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-secondary">
            {preview.aiLevel >= 80 ? (
              <Bot className="h-6 w-6 text-primary" />
            ) : preview.aiLevel <= 20 ? (
              <User className="h-6 w-6 text-foreground" />
            ) : (
              <Zap className="h-6 w-6 text-amber-500" />
            )}
          </div>

          {/* Service name */}
          <h3
            className={cn(
              "text-xl font-bold tracking-tight transition-all duration-300",
              hasName ? "text-foreground" : "text-muted-foreground/40"
            )}
          >
            {hasName ? preview.serviceName : "Your service name..."}
          </h3>

          {/* Description */}
          <p
            className={cn(
              "mt-2 flex-1 text-sm leading-relaxed transition-all duration-300",
              hasDesc ? "text-muted-foreground" : "text-muted-foreground/30"
            )}
          >
            {hasDesc ? preview.description : "Service description will appear here as you chat..."}
          </p>

          {/* Tags */}
          {preview.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {preview.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-secondary px-2 py-0.5 text-xs text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Pricing footer */}
        <div className="relative border-t border-border/60 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <span className="text-2xl font-bold tracking-tight text-foreground">
                  {preview.price || "---"}
                </span>
                <span className="ml-0.5 text-xs font-medium text-muted-foreground">MOD</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1 text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                <span className="text-xs">
                  {preview.deliveryDays > 0 ? `${preview.deliveryDays}d` : "--"}
                </span>
              </div>
              <div className="flex items-center gap-1 text-muted-foreground">
                <Star className="h-3.5 w-3.5" />
                <span className="text-xs">New</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Slider */}
      <div className="rounded-xl border border-border/60 bg-background/60 p-5 backdrop-blur-xl">
        <AISlider value={preview.aiLevel} onChange={onAILevelChange} />
      </div>
    </div>
  );
}
