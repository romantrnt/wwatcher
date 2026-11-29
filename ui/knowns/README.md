# Knowns UI in wwatcher

Official MIT sources from https://ui.knowns.dev/r/ supply Button, ActionButton,
Input, ChatComposer, Menu, Dialog, Tooltip, Tabs, Switch and Slider throughout the application.
`ui/app.tsx` is the new web React shell.
The working room/player controller starts only after the shell is committed.

`npm ci && npm run build:knowns` generates the web entries, shared browser
chunk and Tailwind utilities. Prebuilt output is retained
for production installations that omit development dependencies. Runtime does
not fetch UI source or load a component CDN.

Adapters to upstream:
- ActionButton retains stable controller IDs and localized state labels.
- Dialog accepts an optional ID and uncontrolled external showModal/close.
  Controlled behavior remains available. Native Escape/backdrop/close work.
- TabsTrigger accepts an external ID and panel control target, retaining the
  official moving indicator and keyboard navigation.
- ChatComposer accepts domain input labels, stable ID and optional input retention.
  No AI-specific controls or defaults are shown in the video launcher.
- Protocol inputs are hidden behind actual Knowns Slider and Switch controls;
  the existing sync/voice controller continues to own network state.

The sidebar is a persistent application pane. It deliberately stays nonmodal
so users can talk and manage the queue while the video remains interactive.

The app shell also uses `ascii-reveal` 0.3.0 (Quan Hoang, MIT), with `AsciiSkeleton variant="dither"` and `AsciiReveal preset="dither"`. Its license is shipped at `/licenses/ascii-reveal-MIT.txt`. This does not replace Knowns interactive components.
