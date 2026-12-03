---
name: Hospital Supply Requests
description: Calm, premium medical interface for hospital supply requests
colors:
  primary: "#0B2F66"
  primary-gradient-end: "#1565A8"
  success: "#14A7A0"
  accent: "#C9A227"
  danger: "#B3261E"
  danger-surface: "#FDECEA"
  warning: "#9A5B00"
  warning-surface: "#FFF4E5"
  background: "#F4F7FB"
  text: "#13233F"
  status-surface: "#DCEEF8"
---

# Design System: Hospital Supply Requests

## Overview

**Creative North Star: "Calm Clinical Confidence"**

A quiet, premium medical interface built on deep blues. The product is used in busy hospital departments, so the visual system earns trust through order and legibility, not decoration. A gradient header and a large title give each screen a clear starting point; white cards on a pale blue background carry the work.

The character is calm and confident, never luxurious for its own sake. Nurses and storekeepers need speed above ornament: their screens should read at a glance and stay predictable. The manager's dashboard may carry more visual weight because its job is to make numbers legible and comparable.

**Key Characteristics:**
- Deep blue structure with a single blue gradient.
- White cards on a pale blue field, separated by soft shadows.
- One icon per item; no patient photography.
- Light, purposeful motion only.
- A visible request timeline as the primary state cue.

## Colors

A restrained blue palette with teal for success, red for danger, amber for warning, and gold as a sparse accent.

### Primary

- **Deep Clinical Blue** (#0B2F66): the structural color. Header gradient start, primary actions, key numbers, and selected states.
- **Mid Clinical Blue** (#1565A8): the gradient end for headers; also supports the primary blue in charts and emphasis.

### Secondary

- **Vital Teal** (#14A7A0): success and completion — fulfilled requests, stock received, positive confirmation. Never used as a neutral decoration.

### Tertiary

- **Quiet Gold** (#C9A227): sparse emphasis only. It must not carry a status meaning or compete with teal for success.

### Danger

- **Clinical Red** (#B3261E): rejection, expired items, and destructive actions. Used for text and icons on light surfaces, never as a decorative fill.
- **Danger Surface** (#FDECEA): the light background for danger chips and notices.

### Warning

- **Calm Amber** (#9A5B00): items nearing expiry and items below the minimum. A deliberately dark amber so text still passes contrast on light surfaces.
- **Warning Surface** (#FFF4E5): the light background for warning chips and notices.

### Neutral

- **Pale Ward Blue** (#F4F7FB): the page background behind all cards.
- **Ink Navy** (#13233F): primary text on light surfaces.
- **Status Mist** (#DCEEF8): the background for status chips and other quiet informational surfaces.

### Named Rules

**The Quiet Authority Rule.** Deep blue carries structure and action; teal confirms; gold is rare. If every element is blue or gold, none of them is.

**The Status Is Not Decoration Rule.** Status color must match meaning. Teal is reserved for successful or completed states and is never used just to add color.

**The Never Color Alone Rule.** Every status carries a text label and an icon. Color is reinforcement, not the message.

**The Teal Is a Fill Rule.** Vital Teal may fill a surface with Ink Navy text (5.27:1) or appear as a redundant dot; never use it for text, and never put white text on it.

### Contrast

Verified WCAG ratios (normal text needs 4.5:1; large text and UI icons need 3:1):

- Ink Navy on white **15.67:1**; on Pale Ward Blue **14.59:1**; on Status Mist **13.16:1**.
- Deep Clinical Blue on white **13.02:1**.
- Mid Clinical Blue on white **6.07:1**.
- Clinical Red (#B3261E) on white **6.54:1**; on Pale Ward Blue **6.08:1**; on Status Mist **5.49:1**; on Danger Surface **5.72:1**.
- Calm Amber (#9A5B00) on white **5.43:1**; on Pale Ward Blue **5.05:1**; on Status Mist **4.55:1**; on Warning Surface **4.99:1**.
- Ink Navy on Vital Teal **5.27:1**. White on Vital Teal is only **2.97:1** and must not be used.
- Quiet Gold on white is **2.42:1** — decorative only, never text.

## Typography

**Typeface:** IBM Plex Sans Arabic (SIL Open Font License 1.1), with the platform sans as fallback. The family covers Arabic and Latin, so one voice serves both languages.

**Weights:** 400 Regular, 500 Medium, 600 SemiBold, 700 Bold. Do not load all seven weights.

**Character:** calm and clinical. Large titles anchor the screen; body text stays plain and readable; labels stay short.

### Hierarchy

- **Screen title:** 700, large and prominent, placed inside the gradient header.
- **Section title:** 600, clear but quieter than the screen title.
- **Body:** 400, comfortable reading size with generous line height.
- **Label / metadata:** 500, smaller and quieter; never the only cue for status.

### Named Rules

**The One Family Rule.** Arabic and English share IBM Plex Sans Arabic. Do not mix unrelated display faces to create contrast.

## Layout

Mobile-first and single-column. Each role screen opens with the gradient header and a large title, followed by white cards in a consistent vertical rhythm. Spacing should feel generous enough for a calm medical tone without slowing down scanning.

The same layout must mirror correctly between RTL and LTR. Use start/end positioning, never hard-coded left/right. The manager dashboard must be checked at a phone width, not only on a desktop browser.

## Elevation & Depth

Depth is a hybrid of a gradient header and soft card elevation. The header sits visually above the page; white cards lift off the pale background with a soft, low-contrast shadow. Avoid heavy borders and stacked shadows.

### Named Rules

**The Soft Lift Rule.** Cards may float gently; they must not look like floating panels. Shadows stay soft and subtle enough that the layout still reads as calm.

## Shapes

Corner radius is not fixed yet. Choose one radius language and apply it consistently to cards, chips, and inputs; do not mix sharp and rounded treatments within the same screen.

## Components

### Header

- **Style:** vertical or diagonal gradient from Deep Clinical Blue (#0B2F66) to Mid Clinical Blue (#1565A8).
- **Content:** screen title, role context, and language switch.
- **Tone:** the strongest visual moment on the screen; everything below it stays quiet.

### Buttons

- **Primary:** Deep Clinical Blue background with light text.
- **Success / confirm:** Vital Teal fill with Ink Navy text only (5.27:1); never white text on teal.
- **Danger / destructive:** Clinical Red fill with white text (6.54:1), only for destructive confirmation such as rejecting a request.
- **Secondary:** neutral surface with a clear outline or quieter fill.
- **Rule:** one primary action per view; do not make every button blue.

### Status chips

- **Neutral / pending:** Status Mist background with Ink Navy text and a neutral icon.
- **Success / fulfilled:** Status Mist background with Ink Navy text, an Ink Navy icon, and a Vital Teal dot; the label and icon carry the meaning.
- **Danger / rejected / expired:** Clinical Red text and icon on Danger Surface (#FDECEA).
- **Warning / near expiry / below minimum:** Calm Amber text and icon on Warning Surface (#FFF4E5).
- **Rule:** every state pairs a text label with an icon; color alone is not a status.

### Cards / Containers

- **Background:** white.
- **Shadow:** soft lift, per Elevation & Depth.
- **Content:** one clear subject per card; avoid nesting cards inside cards.

### Item rows

- **Icon:** one consistent icon per supply item.
- **Content:** item name, requested quantity, and fulfillment state.
- **Rule:** icons support recognition; they do not replace the item name.

### Request timeline

- **Purpose:** show the request's state history as a readable sequence.
- **Rule:** the current state is unmistakable; past states stay quieter.

### Manager dashboard

- **Content:** only what the API provides — approval and fulfillment times, shortage counts, daily usage, most-requesting departments, items below minimum, and items nearing expiry.
- **Daily usage chart:** counted in **requests**, never units, because units are not comparable across different items.
- **Rule:** no improvement percentages, before/after comparisons, or derived claims that the API does not calculate.

### Motion

Light and purposeful: state changes, loading, and confirmation. No decorative loops, bouncing, or motion that delays a task.

## Do's and Don'ts

### Do:

- **Do** use the approved palette exactly as tokenized above.
- **Do** use IBM Plex Sans Arabic at 400, 500, 600, and 700 only.
- **Do** keep the gradient header and large title as the screen's anchor.
- **Do** give every supply item a consistent icon.
- **Do** show the request timeline wherever state history matters.
- **Do** pair every status with a text label and an icon.
- **Do** use Clinical Red for rejection or expiry and Calm Amber for near expiry or below minimum.
- **Do** design every screen in both Arabic and English, at phone width.
- **Do** keep the nurse's request path at three taps or fewer.

### Don't:

- **Don't** use patient images or unlicensed illustrations.
- **Don't** add buttons, cards, or numbers for features the system does not have.
- **Don't** show improvement percentages or comparisons that are not computed from real API data.
- **Don't** use `left` / `right`; use `start` / `end`.
- **Don't** put user-facing text in code; it belongs in the translation files.
- **Don't** let decoration slow down the nurse or storekeeper screens.
- **Don't** use gold as a status color or as text.
- **Don't** rely on color alone for any state.
- **Don't** use teal for text or put white text on teal.
- **Don't** use Clinical Red for ordinary emphasis or decoration.
