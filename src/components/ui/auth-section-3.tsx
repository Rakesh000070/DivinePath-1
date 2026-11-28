"use client";

import { Component, type ReactNode } from "react";
import { FlutedGlass } from "@paper-design/shaders-react";
import { Compass, MapPin } from "lucide-react";
import { motion } from "motion/react";

export interface AuthSectionThreeProps {
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  /** Custom form or signed-in content rendered in the left panel. */
  children?: ReactNode;
  /** Editorial callout on the right fluted-glass showcase panel. */
  quote?: string;
  authorName?: string;
  authorRole?: string;
  previewLabel?: string;
  previewImageSrc?: string;
  previewImageAlt?: string;
  previewCaption?: string;
  previewLocation?: string;
}

class ShaderBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

export default function AuthSectionThree({
  eyebrow = "Odisha Explorer AI · Traveler Account",
  heading = "Create an account",
  subheading = "Save custom Odisha itineraries, revisit trip preferences, and export clean travel briefs.",
  children,
  quote = "Plan heritage circuits from Konark and Puri to Chilika and Koraput with clear INR budgets and saved routes in one workspace.",
  authorName = "Odisha Explorer AI",
  authorRole = "Regional Travel Planning Companion",
  previewLabel = "odisha-explorer.ai / my-trips",
  previewImageSrc = "/src/assets/images/hero_konark_odisha_1795890487400.jpg",
  previewImageAlt = "Golden light over Konark Sun Temple sandstone architecture in Odisha",
  previewCaption = "Golden Triangle & Coastal Odisha",
  previewLocation = "Konark · Puri · Bhubaneswar · Chilika",
}: AuthSectionThreeProps) {
  return (
    <section className="bg-ivory px-4 py-6 text-charcoal antialiased [font-synthesis:none] sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto grid min-h-[680px] max-w-[var(--spacing-container)] gap-6 lg:grid-cols-[0.96fr_1.04fr]">
        {/* Left Side - Auth Form Surface */}
        <div className="flex items-center justify-center rounded-[var(--radius-lg)] border border-border-subtle bg-surface px-6 py-10 shadow-[var(--shadow-subtle)] sm:px-10 sm:py-12 lg:px-12 xl:px-16">
          <div className="mx-auto w-full max-w-[460px]">
            <div className="space-y-1.5">
              {eyebrow && (
                <p className="font-mono text-xs font-medium text-terracotta-dark">
                  {eyebrow}
                </p>
              )}
              <h1 className="font-display text-3xl font-semibold tracking-tight text-charcoal sm:text-4xl">
                {heading}
              </h1>
              {subheading && (
                <p className="text-sm leading-relaxed text-charcoal-muted">
                  {subheading}
                </p>
              )}
            </div>

            <div className="mt-7">
              {children ?? (
                <p className="text-sm text-charcoal-muted">
                  Use the Sign In or Register pages to access your Odisha Explorer AI traveler account.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right Side - FlutedGlass Shader & Odisha Preview Showcase */}
        <div className="relative flex min-h-[540px] flex-col overflow-hidden rounded-[var(--radius-lg)] bg-linear-to-b from-forest via-[#112F26] to-[#0B1E18] p-7 text-white sm:p-10 lg:min-h-[680px] lg:p-12">
          {/* Background FlutedGlass Shader (falls back gracefully to CSS gradient if WebGL unavailable) */}
          <div className="pointer-events-none absolute inset-0 z-0 opacity-75">
            <ShaderBoundary>
              <FlutedGlass
                size={0.89}
                shape="lines"
                angle={0}
                distortionShape="prism"
                distortion={0.45}
                shift={0}
                blur={0}
                edges={0.25}
                stretch={0}
                scale={1.11}
                fit="cover"
                highlights={0.12}
                shadows={0.22}
                grainMixer={0.08}
                grainOverlay={0.08}
                colorBack="#173D3200"
                colorHighlight="#D6B56D"
                colorShadow="#0B1E18"
                className="h-full w-full bg-transparent"
              />
            </ShaderBoundary>
          </div>

          {/* Subtle warm radial depth scrim for legible typography */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] bg-linear-to-b from-[#0B1E18]/55 via-transparent to-[#0B1E18]/70"
          />

          <div className="relative z-10 flex h-full w-full flex-col justify-between">
            <div className="max-w-[460px] lg:pt-4">
              <motion.div
                initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-3.5"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-gold/35 bg-white/10 text-gold-soft backdrop-blur-sm">
                  <Compass className="size-5" aria-hidden="true" />
                </div>
                <div>
                  <div className="font-semibold leading-tight text-white">
                    {authorName}
                  </div>
                  <div className="mt-0.5 text-xs text-white/70">
                    {authorRole}
                  </div>
                </div>
              </motion.div>

              <motion.blockquote
                initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{
                  duration: 0.8,
                  delay: 0.12,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-6 font-display text-2xl font-normal leading-snug tracking-[-0.02em] text-ivory sm:text-[28px]"
              >
                “{quote}”
              </motion.blockquote>
            </div>

            {/* Tilted Glass-Framed Odisha Destination Preview */}
            <div className="mt-10 w-full overflow-hidden rounded-[var(--radius-lg)] border border-white/15 bg-[#0B1E18]/70 p-2 shadow-[0_30px_90px_rgba(0,0,0,0.45)] backdrop-blur-xl lg:mt-12 lg:origin-bottom-left lg:-rotate-1">
              <motion.div
                initial={{ opacity: 0, y: 42, filter: "blur(8px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{
                  duration: 0.9,
                  delay: 0.2,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="overflow-hidden rounded-[var(--radius-md)] border border-white/10 bg-[#0F2720]"
              >
                <div className="flex items-center gap-1.5 border-b border-white/10 bg-black/35 px-4 py-2.5 select-none">
                  <div className="size-2 rounded-full bg-terracotta/80" />
                  <div className="size-2 rounded-full bg-gold/75" />
                  <div className="size-2 rounded-full bg-white/30" />
                  <span className="ml-3 font-mono text-[10px] tracking-wider text-white/60">
                    {previewLabel}
                  </span>
                </div>

                <div className="relative aspect-[16/10] w-full overflow-hidden bg-forest">
                  <img
                    src={previewImageSrc}
                    alt={previewImageAlt}
                    className="h-full w-full object-cover object-center"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#0B1E18]/90 via-[#0B1E18]/45 to-transparent px-4 py-3.5">
                    <p className="font-display text-base font-semibold text-white">
                      {previewCaption}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/80">
                      <MapPin className="size-3.5 shrink-0 text-gold" aria-hidden="true" />
                      <span>{previewLocation}</span>
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
