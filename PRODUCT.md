# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Solo gym-goers who train themselves and log their own workouts, primarily on
their phone while at the gym, between sets.

## Product Purpose

InstaGym lets a lifter build a structured training program, run through a
workout session against it, and log sets in real time (weight/reps per set),
then see the finished-session result. It exists to make structured strength
training trackable without pen-and-paper or generic calorie/step trackers.

## Positioning

Unlike generic fitness trackers, InstaGym is built around the
program → session → logged-set → result loop: a program defines the
structure, a session is started from it, sets are logged against that
session (with autofill from the last session and live PR/1RM tracking), and
the session closes into a result. The structured program-to-session
relationship, not just ad-hoc logging, is the mechanism. A program can come
from two places: built by the user from the full exercise library, or
picked ready-made from a curated gallery of professionally-designed
routines (the Explore gallery) — both start the exact same session flow.

## Operating Context

Used mid-workout on a phone at the gym: register/login, browse the Explore
gallery or build a custom program, start a session, log sets set-by-set
(reps+weight or a duration hold, depending on the exercise), finish, view
the result. Also used at home/desk to browse the exercise library, build or
edit programs, or pick a routine from the gallery ahead of a gym visit.

## Capabilities and Constraints

- Auth (register/login), dashboard, programs (create/manage), and the full
  workout-session flow: start → log sets → finish → result.
- Exercise library (~735 exercises, sourced from `RnD/exercises.json`):
  browsable/filterable by muscle and equipment, each with instructions,
  a looping fade-cycle image demo, and suggested alternatives.
- Explore gallery: curated, professionally-authored routines grouped into
  collections (e.g. "7 Minute Workout (Home)", "Full Body", plus sport-
  specific collections like Cycling/Running), each showing difficulty,
  average duration, and frequency. Selecting one starts it directly as a
  program — no copy/edit step required to begin.
- Two set-logging modes, per exercise: **reps** (reps + weight, e.g. Dumbbell
  Fly) and **duration** (a held/timed set in seconds, e.g. TRX Plank) — the
  session UI switches input shape based on the exercise's logging mode.
- Adding a gallery routine to "My Programs" is a bookmark, not a copy — a
  professional routine has one shared row; a user "adding" it just records
  that they saved it. "Great Together" pairings (professionally-curated
  routine combos, e.g. "Fast But Intense" + "7 Intense Minutes") surface in
  the Explore gallery with an "Add Both Workouts" action that bookmarks
  both programs in one tap.
- Business logic mirrors the original PHP app: validation ranges, 1RM
  formulas, autofill-from-last-session, PR tracking, concurrent-session
  guard.
- Stack: React (Vite/TS) frontend, plain PHP/PDO JSON API backend, MySQL.
  UI built on shadcn/ui + Tailwind v4, with a custom `ui-rtl` component set
  used for all UI (see Brand Commitments).
- Explicitly out of scope (current scaffold): social/feed, muscle-heat
  diagram, body-metrics tracker, AI "Smart Trainer" custom-workout
  generation, gamified awards, "remember me", password reset, and writing
  logged sets back into the program template on finish.

## Brand Commitments

- Name: InstaGym.
- Bilingual English/Arabic is a hard requirement, including correct RTL
  layout for Arabic. All UI must be built from `styles/base-nova/ui-rtl/*`
  components, not raw HTML or the non-RTL `ui/` variant, so RTL behaves
  correctly everywhere.

## Evidence on Hand

No testimonials, case studies, press, or real user data exist yet — this is
an early-stage scaffold. Do not fabricate any of the above.

## Product Principles

- Log sets fast, mid-set, one-handed on a phone — logging speed inside a
  session is never sacrificed for anything else.
- The program → session → result structure is the spine of the product;
  every screen should reinforce where the user is in that loop.
- Arabic/RTL is a first-class layout, not a mirrored afterthought.
- Keep scope honest: don't imply features (social, body metrics, muscle
  diagrams) that don't exist yet.

## Accessibility & Inclusion

Full RTL correctness for Arabic is a required standard, not just text
direction — layout, icons, and interaction must mirror properly.
