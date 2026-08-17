---
name: InstaGym
description: A quiet, restrained training-log system built on shadcn/ui primitives, tuned for fast one-handed logging mid-workout.
colors:
  iron-green: "oklch(0.527 0.154 150.069)"
  iron-green-foreground: "oklch(0.982 0.018 155.826)"
  surface: "oklch(1 0 0)"
  surface-foreground: "oklch(0.141 0.005 285.823)"
  card: "oklch(1 0 0)"
  card-foreground: "oklch(0.141 0.005 285.823)"
  secondary: "oklch(0.967 0.001 286.375)"
  secondary-foreground: "oklch(0.21 0.006 285.885)"
  muted: "oklch(0.967 0.001 286.375)"
  muted-foreground: "oklch(0.552 0.016 285.938)"
  accent: "oklch(0.967 0.001 286.375)"
  accent-foreground: "oklch(0.21 0.006 285.885)"
  destructive: "oklch(0.577 0.245 27.325)"
  border: "oklch(0.92 0.004 286.32)"
  ring: "oklch(0.705 0.015 286.067)"
typography:
  heading:
    fontFamily: "'Noto Sans Arabic Variable', 'Geist Variable', sans-serif"
    fontWeight: 500
    lineHeight: 1.375
  body:
    fontFamily: "'Noto Sans Arabic Variable', 'Geist Variable', sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Noto Sans Arabic Variable', 'Geist Variable', sans-serif"
    fontSize: "0.8rem"
    fontWeight: 500
rounded:
  sm: "0.27rem"
  md: "0.36rem"
  lg: "0.45rem"
  xl: "0.63rem"
  2xl: "0.81rem"
spacing:
  card: "1rem"
  card-sm: "0.75rem"
components:
  button-primary:
    backgroundColor: "{colors.iron-green}"
    textColor: "{colors.iron-green-foreground}"
    rounded: "{rounded.lg}"
    padding: "0 0.625rem"
    height: "2rem"
  button-primary-hover:
    backgroundColor: "color-mix(in oklch, {colors.iron-green} 80%, transparent)"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.surface-foreground}"
    rounded: "{rounded.lg}"
  card-default:
    backgroundColor: "{colors.card}"
    textColor: "{colors.card-foreground}"
    rounded: "{rounded.xl}"
    padding: "{spacing.card}"
  input-default:
    backgroundColor: "transparent"
    textColor: "{colors.surface-foreground}"
    rounded: "{rounded.lg}"
    height: "2rem"
    padding: "0.25rem 0.625rem"
---

# Design System: InstaGym

## Overview

**Creative North Star: "The Quiet Gym"**

InstaGym reads as a training log, not a media brand: neutral white and near-black surfaces, restrained typography, and exactly one accent color — Iron Green — spent sparingly on the actions that matter (start a workout, save a set, confirm success). The system inherits shadcn/ui's "new-york" defaults nearly unmodified, and that inheritance is the point: this is a competence-first tool a lifter trusts one-handed between sets, not a place doing visual persuasion. Nothing here shouts. The green shows up on primary actions and PR/positive-trend indicators; everything else stays neutral gray so the accent keeps its meaning.

Density is tight and touch targets stay compact (default control height 2rem/32px) — built for quick taps at arm's length, not generous marketing whitespace. Depth is conveyed by tone and a 1px ring, never by shadow. Full light/dark theming and RTL (Arabic) mirroring are core, not add-ons: every primitive in the `ui-rtl` component set (`frontend/src/styles/base-nova/ui-rtl/*`) already carries logical properties (`ps-`/`pe-` over `pl-`/`pr-`) and direction-aware rendering.

**Key Characteristics:**
- One accent (Iron Green), spent only on primary actions and positive signals — never decorative.
- Flat surfaces, ring-based separation, no shadows anywhere.
- Compact, restrained, precise controls — small tap targets, tight radii, minimal motion.
- RTL and dark mode are structural, not skinned on top.

## Colors

A near-monochrome neutral palette (white/near-black surfaces, cool gray text and borders) with a single spent-sparingly accent.

### Primary
- **Iron Green** (`oklch(0.527 0.154 150.069)` / light-mode; `oklch(0.448 0.119 151.328)` in dark mode): primary buttons, active/selected states, links, and positive trend indicators (e.g. week-over-week volume increase). Foreground pairs with **Iron Green Foreground** (`oklch(0.982 0.018 155.826)`), a near-white for text/icons on the accent.

### Neutral
- **Surface** (`oklch(1 0 0)` light / `oklch(0.141 0.005 285.823)` dark): page background.
- **Surface Foreground** (`oklch(0.141 0.005 285.823)` light / `oklch(0.985 0 0)` dark): primary text.
- **Card** (`oklch(1 0 0)` light / `oklch(0.21 0.006 285.885)` dark): card/popover backgrounds, one step off the page surface in dark mode only.
- **Secondary / Muted / Accent surfaces** (`oklch(0.967 0.001 286.375)` light / `oklch(0.274 0.006 286.033)` dark): secondary buttons, muted backgrounds, hover fills — all share one neutral gray token in this system.
- **Muted Foreground** (`oklch(0.552 0.016 285.938)`): secondary text, captions, timestamps, helper copy.
- **Border / Input** (`oklch(0.92 0.004 286.32)` light / `oklch(1 0 0 / 10%)` dark): all dividers, card rings, and input strokes.
- **Destructive** (`oklch(0.577 0.245 27.325)`): errors, delete/discard actions, invalid-field states — used at low opacity as a background tint (`/10`, `/20`) rather than a solid fill.

### Named Rules
**The One Accent Rule.** Iron Green appears only on primary actions and positive signals. It never decorates headers, backgrounds, or non-interactive chrome — its rarity is what makes "this button matters" legible at a glance mid-set.

**Exception — Explore gallery card color.** Professional routine cards (`ProgramCard`, `ComboMini` in `ExplorePage.tsx`) carry a fixed 6-swatch content color sourced from the routine data itself (`programs.color`, 1-6: green/yellow/blue/purple/orange/pink-red — see `frontend/src/lib/routineColor.ts`), matching the source app's own gallery. This is data-driven category color, not a second interactive accent: it never appears on a button, control, or app chrome, and interactive/action color everywhere else stays Iron-Green-only. Text on these cards is pure black (`text-black`) rather than the theme's `card-foreground` token — the swatch is a fixed literal color independent of light/dark theme, and two of the six (`#8D5CCE`, `#D83C5E`) clear WCAG AA 4.5:1 only against true black, not the app's usual near-black neutral.

## Typography

**Body/Display Font:** `Noto Sans Arabic Variable`, falling back to `Geist Variable`, then generic sans-serif — one variable font stack serves both English and Arabic so weight and rhythm stay consistent across languages.

**Character:** Plain and functional. No display/serif pairing, no decorative weights — the type system exists to be read fast under gym lighting, not admired.

### Hierarchy
- **Title** (500 weight, 1rem / `text-base`, 1.375 line-height): card titles, section headers.
- **Body** (400 weight, 0.875rem / `text-sm`, 1.5 line-height): default UI text, form values, list rows.
- **Label** (500 weight, 0.8rem, tight): form field labels, stat labels, badges.

### Named Rules
**The One Stack Rule.** English and Arabic never fork onto different type families — `Noto Sans Arabic Variable` leads the stack everywhere so language switching never changes the felt texture of the UI.

## Layout

Content sits in a single-column, card-grouped flow (`Card` → `CardHeader`/`CardContent`/`CardFooter`) rather than a dashboard grid system. Spacing is driven by one CSS variable per card (`--card-spacing`: 1rem default, 0.75rem for the `sm` card variant) so internal rhythm scales as one unit, not independently-tuned paddings. Forms stack fields vertically via `FieldGroup`/`Field` with consistent label-above-input spacing. The app is RTL-aware by default: all directional spacing/alignment uses logical Tailwind utilities (`ps-*`, `pe-*`, `text-start`) so the entire layout mirrors correctly under Arabic without component-level conditionals.

## Elevation & Depth

Flat by design — there is no shadow token anywhere in the system. Depth is conveyed entirely through a 1px `ring-foreground/10` on cards and tonal contrast between `background` and `card`/`muted` surfaces (visible mainly in dark mode; in light mode card and page surface are the same white, separated only by the ring). This is a committed rule, not a placeholder.

### Named Rules
**The No-Shadow Rule.** Surfaces separate by a hairline ring and tone shift, never by `box-shadow`. A design that reaches for a drop shadow is reaching for the wrong tool in this system.

## Shapes

Radius is modest and consistent: base `--radius: 0.45rem` (`rounded-lg`), scaling down for small controls (`xs`/`sm` buttons round to 10–12px) and up for larger containers (cards use `rounded-xl`, ≈0.63rem). Nothing in the system uses sharp (0px) or pill (full) radii — corners are softened just enough to feel approachable without softening the "instrument panel" precision of the controls.

## Components

Buttons, inputs, and cards read as restrained and precise: compact by default (32px control height), tight internal padding, and feedback limited to a subtle 1px press-down translate and a focus ring — no bounce, no scale, no color sweep.

### Buttons
- **Shape:** `rounded-lg` (0.45rem), scaling to smaller radii on `xs`/`sm` sizes.
- **Primary:** Iron Green background, Iron Green Foreground text, `h-8` (32px) default height, `px-2.5` padding.
- **Hover / Focus:** hover dims primary to 80% opacity (`hover:bg-primary/80`); focus shows a 3px `ring-ring/50` plus a solid ring-colored border — no color hue shift on either state.
- **Active:** buttons translate down 1px on press (`active:translate-y-px`) as the sole tactile confirmation.
- **Secondary / Outline / Ghost / Destructive / Link:** secondary uses the neutral gray fill; outline is a bordered transparent button; ghost has no border/fill at rest; destructive uses a low-opacity red tint (`/10` bg) rather than a solid red; link renders as underlined Iron Green text.

### Cards / Containers
- **Corner Style:** `rounded-xl` (≈0.63rem), with a variant `--card-spacing` token (1rem default, 0.75rem for `sm`).
- **Background:** `card` token (white in light mode, one step darker than page background in dark mode).
- **Shadow Strategy:** none — see Elevation & Depth. Separation is the 1px `ring-foreground/10`.
- **Footer:** when present, gets a top border and a `muted/50` tint, distinguishing action rows from content.

### Inputs / Fields
- **Style:** transparent background, `border-input` stroke, `rounded-lg`, `h-8` (32px), matching button height so form rows align cleanly.
- **Focus:** border shifts to `ring` color plus a 3px `ring-ring/50` glow — identical focus language to buttons, so focus always reads the same way across the app.
- **Error / Disabled:** invalid fields get a destructive border plus a 3px destructive-tinted ring; disabled fields dim to 50% opacity with a faint background fill.

### Navigation
Uses the `ui-rtl` navigation primitives (`NavBar`, `navigation-menu`); direction-aware by construction so it mirrors correctly under RTL without per-page overrides.

## Do's and Don'ts

### Do:
- **Do** build every screen from `frontend/src/styles/base-nova/ui-rtl/*` components (`Card`, `Button`, `Field`, `Input`, `Alert`, etc.) — this is the one normative visual system for the product.
- **Do** spend Iron Green only on primary actions and positive signals (see The One Accent Rule).
- **Do** use logical spacing utilities (`ps-`/`pe-`, `text-start`) so every screen mirrors correctly in Arabic/RTL without conditional code.
- **Do** keep controls compact (32px default height) and feedback limited to the 1px press translate + ring focus — this system does not do bounce or scale animation.

### Don't:
- **Don't** introduce `box-shadow` anywhere; depth comes from the ring + tonal contrast only.
- **Don't** write raw/unstyled className strings (e.g. `.btn`, `.card`, `.stat-tile`, `.page`) as seen in `DashboardPage.tsx`, `ProgramsPage.tsx`, and `WorkoutSessionPage.tsx` — these predate the `ui-rtl` migration, have no matching stylesheet, and render unstyled. Treat them as a known migration gap to be rebuilt on `ui-rtl`, not as a second valid pattern.
- **Don't** fork typography or spacing between the English and Arabic locales; one type stack and one logical-spacing model serve both.
- **Don't** add a second accent color; the system is built around exactly one.
