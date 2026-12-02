"use client";

import dynamic from "next/dynamic";
import { Component, createElement, type ComponentType, type ErrorInfo, type ReactNode } from "react";
import { BLOCK_RUNTIME } from "@/blocks/runtime";
import type { BlockDescriptor } from "@/blocks/descriptors";
import type { BlockMeta } from "@/blocks/types";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/Skeleton";

function BlockFallbackSkeleton({ frame }: { frame: BlockMeta["frame"] }) {
  const heightClass =
    frame === "panel" ? "h-56" : frame === "card" ? "h-36" : frame === "bleed" ? "h-24" : "h-12";
  return <Skeleton className={cn("w-full", heightClass)} />;
}

// Pre-built module-level registry of lazy `next/dynamic` block wrappers so zero components are constructed during render.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const DYNAMIC_BLOCK_RECORD: Record<string, ComponentType<any>> = Object.fromEntries(
  Object.entries(BLOCK_RUNTIME).map(([id, entry]) => {
    const frame = entry.frame;
    const DynamicComp = dynamic(
      async () => {
        const mod = await entry.loader();
        return { default: mod };
      },
      {
        loading: () => <BlockFallbackSkeleton frame={frame} />,
      }
    );
    return [id, DynamicComp];
  })
);

interface BoundaryProps {
  blockId: string;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
  errorMessage?: string;
}

class BlockErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { hasError: true, errorMessage: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`[BlockRenderer] Error inside block "${this.props.blockId}":`, error, info);
    }
  }

  render() {
    if (this.state.hasError) {
      if (process.env.NODE_ENV === "production") {
        return null;
      }
      return (
        <div
          role="alert"
          className="rounded-[var(--ea-radius-md)] border border-accent-rose/40 bg-accent-rose/5 p-4 text-xs text-[var(--ea-rose-text)]"
        >
          Block &ldquo;{this.props.blockId}&rdquo; threw during render:{" "}
          <span className="font-mono">{this.state.errorMessage}</span>
        </div>
      );
    }
    return this.props.children;
  }
}

export interface BlockRendererProps {
  descriptor: BlockDescriptor;
  /** Render the preview wrapper treatment inside `/blocks` */
  preview?: boolean;
  /** Optional runtime handlers / children merged over JSON descriptor props */
  runtimeProps?: Record<string, unknown>;
  className?: string;
}

export function BlockRenderer({
  descriptor,
  preview = false,
  runtimeProps,
  className,
}: BlockRendererProps) {
  const DynamicComponent = Object.prototype.hasOwnProperty.call(DYNAMIC_BLOCK_RECORD, descriptor.id)
    ? DYNAMIC_BLOCK_RECORD[descriptor.id]
    : undefined;

  if (!DynamicComponent) {
    if (process.env.NODE_ENV !== "production") {
      return (
        <div
          data-unknown-block={descriptor.id}
          role="alert"
          className="rounded-[var(--ea-radius-md)] border border-dashed border-accent-amber/60 bg-accent-amber/10 p-3 text-xs font-mono text-[var(--ea-amber-text)]"
        >
          Unknown block: &ldquo;{descriptor.id}&rdquo;
        </div>
      );
    }
    return null;
  }

  const mergedProps: Record<string, unknown> = {
    ...(descriptor.props ?? {}),
    ...(runtimeProps ?? {}),
  };

  return (
    <div
      data-block-id={descriptor.id}
      data-block-analytics={descriptor.analyticsId}
      className={cn(
        preview ? "w-full" : undefined,
        className
      )}
    >
      <BlockErrorBoundary blockId={descriptor.id}>
        {createElement(DynamicComponent, mergedProps)}
      </BlockErrorBoundary>
    </div>
  );
}
