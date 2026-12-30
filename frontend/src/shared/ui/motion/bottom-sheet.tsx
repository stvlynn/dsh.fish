// beui.dev/components/motion/bottom-sheet

import {
  AnimatePresence,
  motion,
  type PanInfo,
  useDragControls,
  useReducedMotion,
} from "motion/react";
import { type ReactNode, useEffect, useId, useState } from "react";
import { useT } from "@/shared/config/i18n";
import { CloseIcon } from "@/shared/ui/icon";
import { EASE_DRAWER } from "@/shared/lib/ease";
import { TOUCH_GESTURE_CONTENT_CLASS } from "@/shared/lib/touch";
import { cn } from "@/shared/lib/utils";

const DRAWER = { duration: 0.28, ease: EASE_DRAWER } as const;

// A native modal keeps focus in the sheet, outside positioned ancestors.
// Close after the exit transition so focus returns to the original trigger.
function mountModal(node: HTMLDialogElement | null) {
  if (!node) return;
  node.showModal();
  return () => node.close();
}

export interface BottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Heights (0-1 = fraction of viewport, or "auto"). First entry is default. */
  snapPoints?: (number | "auto")[];
  defaultSnap?: number;
  title: string;
  description?: string;
  children?: ReactNode;
  className?: string;
  /** Class for the dismiss scrim. The default is a dim veil without blur. */
  backdropClassName?: string;
  /** Min drag distance (px) past current snap to dismiss. */
  dismissThreshold?: number;
}

export function BottomSheet({
  open,
  onOpenChange,
  snapPoints = [0.5, 0.92],
  defaultSnap = 0,
  title,
  description,
  children,
  className,
  backdropClassName,
  dismissThreshold = 120,
}: BottomSheetProps) {
  const [snap, setSnap] = useState(defaultSnap);
  const t = useT();
  const dragControls = useDragControls();
  const reduce = useReducedMotion();
  const transition = reduce ? { duration: 0 } : DRAWER;
  const uid = useId();
  const titleId = `${uid}-title`;
  const descriptionId = `${uid}-description`;

  useEffect(() => {
    if (open) setSnap(defaultSnap);
  }, [open, defaultSnap]);

  // Lock background scroll while open. overflow:hidden alone is ignored by
  // iOS Safari — boundary scrolls inside the sheet chain to the page, which
  // scrolls underneath and ends up somewhere else on close. position:fixed
  // is the lock that actually holds; restore the scroll position after.
  useEffect(() => {
    if (!open) return;
    const body = document.body;
    const scrollY = window.scrollY;
    const prev = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      overflow: body.style.overflow,
    };
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.overflow = "hidden";

    return () => {
      body.style.position = prev.position;
      body.style.top = prev.top;
      body.style.left = prev.left;
      body.style.right = prev.right;
      body.style.overflow = prev.overflow;
      window.scrollTo(0, scrollY);
    };
  }, [open]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const velocity = info.velocity.y;
    const offset = info.offset.y;

    // Strong downward fling or large drag → dismiss.
    if (velocity > 600 || offset > dismissThreshold) {
      if (snap > 0 && velocity < 800 && offset < dismissThreshold * 1.6) {
        setSnap(snap - 1);
      } else {
        onOpenChange(false);
      }
      return;
    }

    // Strong upward fling → next snap.
    if (velocity < -500) {
      setSnap((current) => Math.min(snapPoints.length - 1, current + 1));
      return;
    }

    // Otherwise snap to nearest by current offset.
    setSnap((current) => {
      if (offset > 80 && current > 0) return current - 1;
      if (offset < -80 && current < snapPoints.length - 1) return current + 1;
      return current;
    });
  };

  const snapValue = snapPoints[snap] ?? snapPoints[0] ?? 0.72;
  const heightStyle =
    snapValue === "auto"
      ? { maxHeight: "92dvh" }
      : { height: `${snapValue * 100}dvh` };

  return (
    <AnimatePresence>
      {open ? (
        <dialog
          ref={mountModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={description ? descriptionId : undefined}
          onCancel={(event) => {
            event.preventDefault();
            onOpenChange(false);
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) onOpenChange(false);
          }}
          className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent"
        >
          <motion.div
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={transition}
            className={cn(
              "pointer-events-none absolute inset-0 bg-foreground/25",
              backdropClassName,
            )}
          />
          <motion.div
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.02, bottom: 0.4 }}
            dragMomentum={false}
            onDragEnd={onDragEnd}
            initial={reduce ? { y: 0, opacity: 0 } : { y: "100%" }}
            animate={reduce ? { y: 0, opacity: 1 } : { y: 0 }}
            exit={reduce ? { y: 0, opacity: 0 } : { y: "100%" }}
            transition={transition}
            style={heightStyle}
            className={cn(
              "material-panel rounded-continuous-xl absolute inset-x-2 bottom-2 mx-auto flex min-h-[min(16rem,94dvh)] max-w-2xl flex-col overflow-hidden",
              className,
            )}
          >
            <div className="material-groove-b relative flex shrink-0 items-center gap-2 px-3 pt-3">
              {/* Only the handle starts a drag. The text stays selectable. */}
              <div
                onPointerDown={(event) => dragControls.start(event)}
                className={cn(
                  "absolute left-1/2 top-0 flex h-5 w-20 -translate-x-1/2 cursor-grab touch-none items-center justify-center active:cursor-grabbing",
                  TOUCH_GESTURE_CONTENT_CLASS,
                )}
              >
                <div className="material-bar h-1.5 w-10 rounded-full bg-muted-foreground/40" />
              </div>
              <div className="min-w-0 flex-1 py-2">
                <h2 id={titleId} className="material-text line-clamp-2 text-sm font-semibold">
                  {title}
                </h2>
                {description ? (
                  <p id={descriptionId} className="mt-0.5 text-sm text-muted-foreground">
                    {description}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                aria-label={t("common.close")}
                onClick={() => onOpenChange(false)}
                className="press hit-area grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <CloseIcon className="size-4" weight="bold" />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-3 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-2">
              {children}
            </div>
          </motion.div>
        </dialog>
      ) : null}
    </AnimatePresence>
  );
}
