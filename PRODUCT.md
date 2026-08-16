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
relationship, not just ad-hoc logging, is the mechanism.

## Operating Context

Used mid-workout on a phone at the gym: register/login, create or select a
program, start a session, log sets set-by-set, finish, view the result.
Also used at home/desk to build or edit programs ahead of a gym visit.

## Capabilities and Constraints

- Auth (register/login), dashboard, programs (create/manage), and the full
  workout-session flow: start → log sets → finish → result.
- Business logic mirrors the original PHP app: validation ranges, 1RM
  formulas, autofill-from-last-session, PR tracking, concurrent-session
  guard.
- Stack: React (Vite/TS) frontend, plain PHP/PDO JSON API backend, MySQL.
  UI built on shadcn/ui + Tailwind v4, with a custom `ui-rtl` component set
  used for all UI (see Brand Commitments).
- Explicitly out of scope (current scaffold): social/feed, full
  exercise-library browsing (flat picker list only), muscle-heat diagram,
  body-metrics tracker, "remember me", password reset, and writing logged
  sets back into the program template on finish.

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
