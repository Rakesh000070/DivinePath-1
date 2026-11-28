import * as React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Compass } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * NotchedProjectCard
 *
 * A project/destination card whose cover has a rounded notch bitten out of its
 * bottom-right corner, with the "open" arrow nested inside it. The cut is
 * concentric with the arrow disc, and filleted where it meets the cover's
 * edges, so the cover curves into it instead of ending on a point.
 *
 * The notch is drawn by three layers painted in the colour of the surface
 * BEHIND the card (`surface`, the page background by default). Put the card
 * on a different background and pass that colour, or the notch shows.
 *
 * Optional extras:
 * - `screen`: a product screen layered over the cover photo. The photo holds
 *   still and the screen grows on hover, so the card gains depth instead of
 *   just zooming.
 * - `monochrome`: the cover sits in black and white and takes its colours
 *   back on hover or keyboard focus.
 */

export interface NotchedProjectCardProps {
  href: string;
  title: string;
  description?: string;
  /** optional quiet metadata line rendered above the title */
  meta?: string;
  /** cover photograph */
  image?: string;
  imageAlt?: string;
  /** optional subtitle displayed inside fallback when image is unavailable */
  fallbackSubtitle?: string;
  /** optional aspect ratio utility for the cover frame (defaults to aspect-[4/3]) */
  aspectClass?: string;
  /** a pill at the top of the cover, e.g. the year */
  badge?: string;
  tags?: string[];
  /** a product screen over the photo (transparent PNG/WebP works best) */
  screen?: { src: string; alt: string; className?: string };
  /** a dark wash between the photo and the screen, 0 to 1 */
  dim?: number;
  monochrome?: boolean;
  /** the colour behind the card; the notch is painted in it */
  surface?: string;
  /** the arrow disc's fill on hover (any CSS colour); defaults to the theme's primary */
  accent?: string;
  /** the arrow's colour on that fill; pick one that contrasts with `accent` */
  accentForeground?: string;
  className?: string;
}

const DISC = 64; // the arrow disc, px
const BLOCK = 80; // the notch block, px (radius = BLOCK - DISC / 2)
const FILLET = 28; // the curve where the cut meets the cover's edges, px

export function NotchedProjectCard({
  href,
  title,
  description,
  meta,
  image,
  imageAlt = "",
  fallbackSubtitle = "Odisha Travel Archive",
  aspectClass = "aspect-[4/3]",
  badge,
  tags = [],
  screen,
  dim = screen ? 0.45 : 0,
  monochrome = false,
  surface = "var(--color-background)",
  accent,
  accentForeground = "#0a0a0a",
  className,
}: NotchedProjectCardProps) {
  const [imgError, setImgError] = React.useState(false);

  const tone = monochrome
    ? "grayscale transition-[filter,scale] duration-500 group-hover:grayscale-0 group-focus-visible:grayscale-0"
    : "transition-[scale] duration-500";

  const showFallback = !image || imgError;
  const isInternalRoute = href.startsWith("/");

  const cardClassName = cn(
    "group flex flex-col rounded-[28px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background",
    className,
  );

  const content = (
    <>
      <div className="relative">
        {/* the cover */}
        <div
          className={cn(
            "relative overflow-hidden rounded-[28px] bg-muted",
            aspectClass,
          )}
        >
          {showFallback ? (
            <div
              role="img"
              aria-label={imageAlt || title}
              className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-forest via-forest-soft to-forest-hover p-6 pr-24 pb-10 text-ivory"
            >
              <div className="flex items-center gap-2 text-gold-soft/90">
                <Compass className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                <span className="font-mono text-xs tracking-wide">{fallbackSubtitle}</span>
              </div>
              <div className="space-y-1 border-t border-gold/30 pt-3">
                <p className="font-display text-lg font-semibold leading-snug text-ivory">
                  {title}
                </p>
                <p className="text-xs text-ivory/80">
                  Visual photography preview currently unavailable
                </p>
              </div>
            </div>
          ) : (
            <img
              src={image}
              alt={screen ? "" : imageAlt}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              onError={() => setImgError(true)}
              className={cn(
                "absolute inset-0 h-full w-full object-cover",
                tone,
                !screen && "group-hover:scale-[1.04]",
              )}
            />
          )}

          {dim > 0 && !showFallback && (
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{ backgroundColor: `rgb(0 0 0 / ${dim})` }}
            />
          )}

          {screen && (
            <img
              src={screen.src}
              alt={screen.alt}
              referrerPolicy="no-referrer"
              className={cn(
                "absolute bottom-0 right-0 w-[82%] origin-bottom-right drop-shadow-[0_18px_40px_rgba(0,0,0,0.5)] group-hover:scale-[1.07]",
                tone,
                screen.className,
              )}
            />
          )}

          {badge && (
            <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center pt-4">
              <span className="rounded-full border border-white/40 bg-black/35 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                {badge}
              </span>
            </div>
          )}
        </div>

        {/* the notch: a block with a concave corner, and a fillet at each
            end where the cut meets the cover's right and bottom edges */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 right-0"
          style={{
            width: BLOCK,
            height: BLOCK,
            borderTopLeftRadius: BLOCK - DISC / 2,
            background: surface,
          }}
        />
        {[
          { bottom: BLOCK, right: 0 },
          { bottom: 0, right: BLOCK },
        ].map((pos, i) => (
          <div
            key={i}
            aria-hidden="true"
            className="absolute"
            style={{
              ...pos,
              width: FILLET,
              height: FILLET,
              background: `radial-gradient(circle at top left, transparent ${FILLET - 0.5}px, ${surface} ${FILLET}px)`,
            }}
          />
        ))}

        {/* the arrow, nested in the notch */}
        <span
          aria-hidden="true"
          className={cn(
            "absolute bottom-0 right-0 flex items-center justify-center rounded-full border border-border-subtle bg-secondary text-secondary-foreground transition-[background-color,color,border-color,scale] duration-300 group-hover:scale-105 group-hover:border-transparent",
            accent
              ? "group-hover:bg-[var(--card-accent)] group-hover:text-[var(--card-accent-fg)]"
              : "group-hover:bg-primary group-hover:text-primary-foreground",
          )}
          style={
            {
              width: DISC,
              height: DISC,
              "--card-accent": accent,
              "--card-accent-fg": accentForeground,
            } as React.CSSProperties
          }
        >
          <ArrowUpRight className="size-5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>

      {meta && (
        <p className="mt-3.5 text-xs font-medium text-muted-foreground">{meta}</p>
      )}
      <h3
        className={cn(
          "font-display text-xl font-semibold tracking-tight text-foreground transition-colors duration-150 group-hover:text-forest",
          meta ? "mt-1" : "mt-4",
        )}
      >
        {title}
      </h3>
      {description && (
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
      {tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {tags.map((t, i) => (
            <li
              key={`${t}-${i}`}
              className="rounded-md bg-secondary px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-secondary-foreground"
            >
              {t}
            </li>
          ))}
        </ul>
      )}
    </>
  );

  if (isInternalRoute) {
    return (
      <Link to={href} className={cardClassName}>
        {content}
      </Link>
    );
  }

  return (
    <a href={href} className={cardClassName}>
      {content}
    </a>
  );
}

export default NotchedProjectCard;
