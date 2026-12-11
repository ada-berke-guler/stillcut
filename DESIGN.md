---
name: Stillcut
description: Frame extraction from video, reviewed as a contact sheet on paper; everything stays on the device.
colors:
  paper: "#f7f7f4"
  white: "#ffffff"
  ink: "#111111"
  ink-soft: "#2b2b2b"
  line: "#c9ccc8"
  line-soft: "#e2e3df"
  muted: "#5d605c"
  grease-red: "#cc3318"
  grease-red-deep: "#a8280f"
  grease-red-tint: "#f6e3de"
  edge-amber: "#e8a13a"
  film: "#111111"
  film-empty: "#262626"
  proof-green: "#1d6b45"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1.45
    letterSpacing: "-0.02em"
  wordmark:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    letterSpacing: "0.08em"
  figures:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontWeight: 500
    letterSpacing: "0.01em"
    fontFeature: "tnum"
  edge-print:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.05em"
    fontFeature: "tnum"
  action:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "19px"
    fontWeight: 700
    letterSpacing: "0.01em"
    fontFeature: "tnum"
rounded:
  none: "0px"
spacing:
  hair: "4px"
  xs: "6px"
  sm: "8px"
  strip-gap: "10px"
  md: "16px"
  panel: "20px"
  stack: "22px"
  gutter: "24px"
  sheet: "28px"
components:
  button:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.none}"
    padding: "7px 13px"
  button-hover:
    backgroundColor: "{colors.line-soft}"
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.none}"
    padding: "7px 13px"
  button-ink-hover:
    backgroundColor: "{colors.ink-soft}"
  button-danger:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "7px 13px"
  button-danger-hover:
    backgroundColor: "{colors.grease-red-tint}"
    textColor: "{colors.grease-red-deep}"
  button-mark:
    backgroundColor: "{colors.grease-red}"
    textColor: "{colors.white}"
    rounded: "{rounded.none}"
    padding: "7px 13px"
  button-extract:
    backgroundColor: "{colors.grease-red}"
    textColor: "{colors.white}"
    typography: "{typography.action}"
    rounded: "{rounded.none}"
    padding: "14px 16px"
  button-extract-hover:
    backgroundColor: "{colors.grease-red-deep}"
  button-extract-disabled:
    backgroundColor: "{colors.line}"
    textColor: "{colors.muted}"
  chip:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "5px 8px"
    width: "36px"
  chip-on:
    backgroundColor: "{colors.white}"
    textColor: "{colors.grease-red}"
  segment-on:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    padding: "8px 10px"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "7px 9px"
  tab-add:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "6px 12px"
  film-strip:
    backgroundColor: "{colors.film}"
    textColor: "{colors.edge-amber}"
    padding: "20px 12px 24px"
  frame-unexposed:
    backgroundColor: "{colors.film-empty}"
  header:
    backgroundColor: "{colors.paper}"
    height: "60px"
    padding: "0 24px"
---

# Design System: Stillcut

## Overview

**Creative North Star: "The Contact Sheet"**

Stillcut's gallery is a photographer's proof sheet. Frames are printed edge to edge on black film strips laid on cool paper, each one carrying its frame number and time in amber edge print, and the keepers are circled by hand in grease pencil. Everything around the strips is the desk the sheet lies on: flat paper, black ink hairlines, square corners, plain type. The interface does not compete with the photographs; the only loud mark on the page is the red the reviewer puts there.

The world explicitly refuses two things: the dark video-editor console (timeline chrome, charcoal panels, glowing accents) and the rounded-card SaaS uploader (soft cards, drop shadows, pastel dashed drop zones). The theme is light only. The scene is a person at a desk indoors reviewing photographs, and a proof sheet is read on white paper. The full-size loupe is the one dark room, and it is film black, not an editor theme.

Material honesty carries the system. Film is drawn as film (rebate black, paper-coloured sprocket windows, edge print), paper as paper, ink as 1px rules. Nothing floats, nothing glows, nothing is rounded.

**Key Characteristics:**
- Cool paper ground with 1px black ink rules; no shadows, no smooth gradients, no rounded corners.
- Black film strips with sprocket windows punched in paper colour and amber edge print under every frame.
- One grease-pencil red, reserved for selection loops, the primary extract action, and active states.
- Archivo for words, Archivo Narrow with tabular figures for every number.
- A hand-drawn red loop is the selection mark, drawn in as a stroke and shown instantly under reduced motion.

## Colors

A near-monochrome paper-and-ink palette with two film colours and a single red that means "the reviewer chose this".

### Primary
- **Grease-Pencil Red** (#cc3318): Selection loops, the extract button, the selected-count text, active tab underline, active chip, the "cut" in the wordmark, focus rings, caret, progress fill, inline red links (Add range, empty-state link). Never decorative.
- **Red Deep** (#a8280f): Hover/pressed state of red fills; error and warning text (on paper and on Red Tint).
- **Red Tint** (#f6e3de): Background of error messages, invalid inputs, and the danger button's hover.

### Secondary
- **Edge-Print Amber** (#e8a13a): Frame numbers and timestamps printed on the film rebate, and the spinner's moving arc. Lives only on film black.

### Neutral
- **Paper** (#f7f7f4): The page ground, header, panel, sheet bar, loupe bar. Cool, not cream.
- **White** (#ffffff): The fill of controls sitting on paper (inputs, chips, segmented switches, buttons), and the text on ink and red fills.
- **Ink** (#111111): All body text, 1px structural rules (header, panel edge, control borders), the inked button and the "on" state of segmented switches and the language toggle.
- **Ink Soft** (#2b2b2b): Hover of inked buttons.
- **Film** (#111111): Film rebate behind frames, the preview's 6px black frame, the loupe's print border.
- **Film Empty** (#262626): Unexposed frame windows (empty-state strips, pending cells while extraction runs).
- **Line** (#c9ccc8): Secondary hairlines (sheet bar bottom, footer top, range separators, chip borders at rest, action separator) and the disabled extract fill.
- **Line Soft** (#e2e3df): Hover fill of plain buttons and segments, neutral message ground, progress track.
- **Muted** (#5d605c): Secondary text, field labels, metadata, inactive tab names, resting icon buttons.
- **Proof Green** (#1d6b45): Only the privacy shield icon and the "saved" status line. It certifies; it never decorates.

### Named Rules

**The One Red Rule.** Grease-Pencil Red marks exactly three things: what the reviewer selected, the primary extract action, and the active state of a control (active tab, active chip, focus). If a red element is none of these, it is wrong. Destructive actions are not red at rest: the delete button is an ink-outlined button that turns red only on hover.

**The Accessible Red Rule.** The direction contract named the red #D9381E. The build ships #cc3318 instead, an accessibility-forced adaptation: #D9381E on Paper measures about 4.3:1 and fails the 4.5:1 body-text minimum, while #cc3318 reaches about 4.8:1 on Paper and about 5.2:1 under white text. Do not "restore" #D9381E; any future red must clear 4.5:1 both as text on Paper and as a fill under white text.

**The Amber Stays On Film Rule.** Edge-Print Amber appears only on film black, where it reads at about 8.6:1. It is never used on paper, where it fails as text and would break the material logic.

## Typography

**UI Font:** Archivo (self-hosted variable woff2, weights 400 to 700, latin and latin-ext), fallback ui-sans-serif, system-ui. A sturdy grotesque with enough weight at 600/700 to carry hierarchy without size jumps.
**Figures Font:** Archivo Narrow (self-hosted, weights 500 to 700), fallback Arial Narrow. Used with tabular figures for every number in the product: frame counts, sizes, durations, timestamps, resolution, edge print, and the extract button's frame count.

Base size is 15px with 1.45 line height. Hierarchy is carried by weight (400 / 600 / 700) and tight negative tracking at the top, not by large size steps.

### Hierarchy
- **Display** (700, 30px, -0.02em): The empty-state title only.
- **Wordmark** (700, 22px, -0.02em): "Stillcut", with "cut" in Grease-Pencil Red.
- **Headline** (700, 20px, -0.01em): The folder title in the sheet bar.
- **Title** (600, 14px, 1.25): Tab names, button labels, segmented switch labels.
- **Body** (400, 15px, 1.45): Running text, inputs, hints at 12 to 14px in Muted.
- **Label** (600, 12px, 0.08em, uppercase, Muted): Form field labels in the settings column only.
- **Figures** (Archivo Narrow 500, tabular, 0.01em): Every number. Applied by the `.num` utility.
- **Edge Print** (Archivo Narrow 600, 12px, 0.05em, line-height 1, Amber): Frame number left, time right, under each frame; 15px in the loupe.
- **Action** (Archivo Narrow 700, 19px, 0.01em): The extract button, which leads with a frame count.

**The Narrow Figures Rule.** If it is a number, it is set in Archivo Narrow with tabular figures. Words stay in Archivo.

## Layout

A fixed desktop workbench: a 60px header (24px side padding, 28px gaps, 1px ink rule below), then a two-column work area of a 380px settings column (1px ink rule on its right) beside the contact sheet, then a thin footer (12px, Line rule above). The whole app fills `100dvh`; the settings column and the sheet scroll independently.

- **Settings column:** 20px padding, 12px stack, 22px between field groups. The extract action is pinned in a foot block (14px 20px 18px padding) below a 1px ink rule.
- **Sheet:** a sticky sheet bar (16px 28px 14px, Line rule below) holding title, counts and actions; strips below with 28px side padding and 22px between strips.
- **Strips:** frames per strip are computed from available width (narrowest frame about 200px), clamped to 2 to 8; five at typical desktop width. Frames sit 10px apart inside 20px 12px 24px of rebate.
- **Breakpoint:** at 900px and below the work area becomes one column, the header wraps (privacy proof and tabs each take a full row), and side padding drops to 16px.

Spacing values observed: 4, 6, 8, 10, 16, 20, 22, 24, 28px.

## Elevation & Depth

No shadows. Depth is the difference between paper and film: the black strips are the only "raised" material, and they are flat. Layering is by tone and by 1px rules, never by blur or offset.

**Shadow Vocabulary:** none. The single `box-shadow` in the build is `inset 0 0 0 1px` on the active chip, which is a doubled border (2px red edge without reflow), not elevation.

**The Flat Desk Rule.** Nothing casts a shadow and nothing glows. If an element needs to stand out, it changes from paper to ink or film, or it gets circled in red.

## Shapes

Square corners everywhere (0px radius, enforced on inputs). Borders are 1px solid Ink for structure and controls, 1px solid Line for secondary separation. Focus is a 2px red outline (offset 2px, or -1px inside fields; paper-coloured on frames so it reads on film).

Recurring form language:
- **Film strip:** a Film block whose top and bottom carry sprocket windows: 6px tall, 9px paper windows every 22px (a hard-stop repeating pattern at 92% opacity), inset 12px from the ends.
- **Grease-pencil loop:** an open, slightly tilted, wobbling ellipse (3.4px round-capped red stroke) that overshoots its start, seeded per frame so the same frame always gets the same loop.
- **Icons:** a single-weight line set at 1.5px with square caps and mitred joins, `currentColor`.
- The spinner is the one round shape (an amber arc on Film Empty); it is a mechanism, not a surface.

**The Hairline Rule.** Structural and control borders are solid 1px. No dashed or dotted borders, including the Add video control and drop targets.

## Components

### Buttons
Square, flat, labelled in Title type, with an optional 16px line icon.
- **Plain** (`.btn`): White fill, 1px Ink border, 7px 13px. Hover Line Soft. Disabled at 40% opacity.
- **Inked** (`.btn-ink`): Ink fill, white text; the primary save action (Save to folder, or ZIP where folder save is unavailable). Hover Ink Soft.
- **Danger** (`.btn-danger`): Identical to Plain at rest (ink border, ink text). On hover only: Red Deep text, red border, Red Tint fill.
- **Mark** (`.btn-mark`): Red fill and border, white text; the "Selected" state of the loupe's select toggle.
- **Icon** (`.btn-icon`): Plain with 7px padding.
- **Extract** (`.btn-extract`): Full-width red block in Action type, 14px 16px, no border, pinned at the column foot. Hover Red Deep. Disabled Line fill with Muted text.

### Chips and switches
- **Interval chips:** White, 1px Line border, 15px/600 Narrow figures, min 36px wide. Hover Ink border. On: red border doubled by an inset 1px, red text.
- **Segmented switches** (whole/ranges, PNG/JPEG): 1px Ink box, cells divided by Ink rules, 8px 10px. On: Ink fill, white text. Hover on an off cell: Line Soft.
- **Language toggle:** the same logic, compact (4px 9px, 12px/700, 0.04em).

### Inputs
White fill, 1px Ink border, 0 radius, 7px 9px. Focus: 2px red outline inset. Invalid: red border on Red Tint. The interval input is a suffix group (19px/600 figures with a Muted unit). Range time fields carry an inline "now" text button (Muted, red on hover).

### Navigation (header)
Paper header, 1px Ink rule. Video tabs show name (Title, Muted, Ink when active or hovered) over a Narrow frame count; the active tab gets a 2px red underline sitting on the header rule. Close is a Muted icon, red on hover. **Add video** is a solid 1px Ink outlined button on paper, hover White. The privacy proof sits right: green shield, "0 bytes uploaded" in Ink figures, storage note in Muted.

### Signature: Film strip and frame
The contact sheet's unit. Each frame is the image on a black ground, then an edge-print row (number left, time right) in Amber. Hover brightens the image to 110% and reveals two 30px ink tool squares (open, download) at the top right, red on hover. Selection draws the grease-pencil loop around the image, overshooting it and stopping above the edge print (inset -9px/-10px). Cells still being extracted are Film Empty; trailing cells that complete a partial strip are unexposed frame windows (#1c1c1c) at the video's aspect ratio, so every strip is a whole strip.

### Signature: Loupe
Full-screen film black (#0b0b0b) with the frame printed on Film with a 10px border and its edge print beneath at 15px. A paper bar below (1px Ink rule) holds previous/next, filename and Narrow metadata, Select (Mark when selected), Download, Delete (Danger), Close. When the frame is selected, the grease-pencil loop circles the frame number in the edge print, not the photograph, so the full-size image stays unmarked for inspection.

### Messages and progress
Messages are flat blocks (8px 10px, 13px) on Line Soft; errors in Red Deep on Red Tint. Progress is a 6px Line Soft track with a red fill easing at 0.3s. Save status lines use Proof Green for success and Red Deep for errors.

### Empty state
A centred blank film strip of five unexposed frames numbered in edge print, which lifts 4px on hover or while a file is dragged over the window (the whole window then gets a 3px red inset frame). Title in Display, a red underlined "choose" link, formats and the privacy line below.

## Do's and Don'ts

### Do:
- **Do** keep the ground Paper (#f7f7f4) and draw structure with 1px Ink (#111111) rules.
- **Do** put every frame on a Film (#111111) strip with paper sprocket windows and Amber (#e8a13a) edge print showing its number and time.
- **Do** reserve Grease-Pencil Red (#cc3318) for selection, the extract action, and active states, with Red Deep (#a8280f) for its hover and for error text.
- **Do** set every number in Archivo Narrow with tabular figures.
- **Do** mark selection with the hand-drawn grease-pencil loop, drawn in over 0.42s and shown instantly under reduced motion.
- **Do** fill out a partial strip with unexposed frame windows rather than leaving it short.
- **Do** circle the frame number in the loupe's edge print when a frame is selected, leaving the photograph unmarked.
- **Do** keep destructive buttons ink at rest; red appears only on hover.

### Don't:
- **Don't** use shadows, glows, blurs, or smooth colour gradients; the only gradient in the system is the hard-stop pattern that punches sprocket windows.
- **Don't** round corners on any surface or control.
- **Don't** use dashed or dotted borders; Add video and drop targets use a solid 1px hairline.
- **Don't** use red for decoration, illustration, or resting destructive actions.
- **Don't** use #D9381E or any red below 4.5:1 on Paper.
- **Don't** put Amber on paper.
- **Don't** add a dark theme or a charcoal editor console look; the loupe is the only dark surface.
- **Don't** build rounded cards, pastel drop zones, or floating panels.
