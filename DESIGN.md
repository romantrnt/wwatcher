---
name: wwatcher
description: Monochrome web surfaces and separate local desktop/Material Android rooms around the shared video engine.
colors:
  page: '#08080a'
  body: '#ededef'
  dim: '#a3a3ac'
  layer: '#101014'
  field: rgba(0,0,0,.34)
  raised: rgba(255,255,255,.08)
  rule: rgba(255,255,255,.12)
  glass: rgba(20,20,26,.44)
  toolbar: rgba(8,8,10,.62)
  glass-hi: rgba(255,255,255,.2)
  glass-shadow: rgba(0,0,0,.6)
  key: '#eeedeb'
  key-ink: '#252526'
  focus: '#babbb8'
  error: '#ffb3ab'
  screen: '#000'
  foreground: oklch(98.5% 0 0)
  background: oklch(14.5% 0 0)
  card: oklch(18.5% 0 0)
  card-foreground: oklch(98.5% 0 0)
  muted: oklch(26.9% 0 0)
  muted-foreground: oklch(70.8% 0 0)
  border: oklch(100% 0 0 / .1)
  primary: oklch(92.2% 0 0)
  primary-foreground: oklch(20.5% 0 0)
  input: oklch(100% 0 0 / .15)
  ring: oklch(55.6% 0 0)
  ascii-accent: '#e9e5dd'
  ascii-skeleton: '#b4b4b2'
  ascii-glyph: '#c0beb8'
  ascii-surface: '#323234'
  ascii-flash: '#eeedeb'
  light-page: '#f6f6f7'
  light-body: '#141416'
  light-dim: '#5f5f68'
  light-layer: '#fff'
  light-field: rgba(0,0,0,.04)
  light-raised: rgba(0,0,0,.05)
  light-rule: rgba(0,0,0,.14)
  light-glass: rgba(255,255,255,.5)
  light-toolbar: rgba(246,246,247,.62)
  light-glass-hi: rgba(255,255,255,.95)
  light-glass-shadow: rgba(30,30,60,.14)
  light-foreground: oklch(14.5% 0 0)
  light-background: oklch(100% 0 0)
  light-card: oklch(100% 0 0)
  light-card-foreground: oklch(14.5% 0 0)
  light-muted: oklch(97% 0 0)
  light-muted-foreground: oklch(55.6% 0 0)
  light-border: oklch(92.2% 0 0)
  light-primary: oklch(20.5% 0 0)
  light-primary-foreground: oklch(98.5% 0 0)
  light-input: oklch(92.2% 0 0)
  light-ring: oklch(70.8% 0 0)
  light-key: '#303032'
  light-key-ink: '#f6f6f2'
  light-focus: '#64665f'
  light-error: '#a32b21'
  light-ascii-skeleton: '#7b7b76'
  light-ascii-surface: '#f1f1ee'
  light-ascii-flash: '#29292b'
typography:
  display-ru:
    fontFamily: Bad Script, Onest, Noto Sans SC, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif
    fontSize: clamp(54px,5.4vw,78px)
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0em
  display-en:
    fontFamily: Playwrite AU SA, Onest, Noto Sans SC, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif
    fontSize: clamp(42px,4.2vw,60px)
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: 0em
  display-zh:
    fontFamily: LXGW WenKai TC, Noto Sans SC, sans-serif
    fontSize: 72px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0em
  body:
    fontFamily: Onest, Noto Sans SC, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.5
  title:
    fontFamily: Onest, Noto Sans SC, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif
    fontSize: 21px
    fontWeight: 550
    lineHeight: 1.25
    letterSpacing: -0.025em
  directory-heading:
    fontFamily: Onest, Noto Sans SC, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif
    fontSize: clamp(24px,3vw,32px)
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: -0.025em
  time:
    fontFamily: Geist Mono, ui-monospace, monospace
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  button-xs: 7px
  button-sm: 8px
  button-md: 9px
  button-lg: 10px
  player: 12px
  admission: 14px
  overlay: 16px
  desktop-stage: 10px
spacing:
  compact: 8px
  control: 12px
  companion: 14px
  card-inset: 20px
  dialog-inset: 24px
  admission: 28px
  shell-gutter: 40px
  desktop-stage-inset: 20px
  desktop-rail-inset: 14px
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.primary-foreground}'
    rounded: '{rounded.button-md}'
    height: 32px
    padding: 0 14px
  button-secondary:
    backgroundColor: '{colors.card}'
    textColor: '{colors.foreground}'
    rounded: '{rounded.button-md}'
    height: 32px
    padding: 0 14px
  button-ghost:
    textColor: '{colors.muted-foreground}'
    rounded: '{rounded.button-md}'
    height: 32px
    padding: 0 14px
  hero-action:
    rounded: '{rounded.player}'
    height: 48px
    padding: 0 22px
  companion:
    backgroundColor: '{colors.glass}'
    rounded: '{rounded.player}'
    padding: 14px
  dialog:
    backgroundColor: color-mix(in srgb,var(--page) 86%,transparent)
    textColor: '{colors.body}'
    rounded: '{rounded.overlay}'
    width: min(560px,calc(100% - 32px))
    padding: 0 0 22px
  settings-sheet:
    backgroundColor: color-mix(in srgb,var(--page) 90%,transparent)
    textColor: '{colors.body}'
    width: min(400px,100vw)
  public-room-card:
    backgroundColor: '{colors.glass}'
    textColor: '{colors.card-foreground}'
    rounded: '{rounded.overlay}'
  locale-trigger:
    height: 36px
  desktop-stage:
    backgroundColor: '#000'
    rounded: '{rounded.desktop-stage}'
  desktop-queue-rail:
    backgroundColor: color-mix(in srgb,var(--page) 40%,transparent)
    padding: 18px 14px 14px
    width: 260px
  desktop-conversation:
    backgroundColor: color-mix(in srgb,var(--page) 46%,transparent)
    padding: 18px 16px 0
    width: 328px
---

# Design System: wwatcher

## Overview

**Creative North Star: "An open screen, a quiet room"**

This record describes the ordinary website and separate native room presentation sources. The saved native UI checkpoint is `4e3643bd1c858ca9e6c7089e28746920e907abdd`; the current reported functional integration is `ca34d71`. Black translucent materials and stock monochrome Knowns controls give video and conversation a quiet surround. The landing uses one localized handwritten question across two intentional lines, then two actions; ordinary text stays in Onest. Provider glyphs are white assets, inverted in light mode. There is no lime action override or colored pixel-provider direction.

The exact supplied dark/light fish films remain full-window atmosphere. The ordinary website keeps its landing, discovery and player/companion composition. Desktop is a separate local React/Knowns workspace around a sandboxed engine view; Android is real Material Views around a Main-owned WebView stage. Explicit trusted `wwatcherClient.attach()` selects engine-only presentation. UA or query parameters alone do not do that, and the website stays intact without attach. This records source and screenshot evidence, not visual approval or production acceptance. Source Electron composite captures predate final gear/mix fixes; the functional executor reports fast mix 3/3 and RTP on `ca34d71`. Latest Android runtime, packaged AppImage/EXE, physical Windows and cross-network acceptance remain open.

**Key Characteristics:**
- Transparent black or pale materials over the full-viewport film.
- Standard monochrome Knowns controls and white provider glyphs.
- A two-line question with locale-specific handwriting and plain Onest controls.
- Live discovery and explicit room visibility on the ordinary website.
- A local desktop workspace and real Android pages around a shared engine stage.

## Colors

The frontmatter preserves the actual CSS color formats, including rgba glass and OKLCH Knowns semantic colors. Application chrome and Knowns have distinct roles; they are not interchangeable aliases. The light-prefixed values replace matching root roles in light mode. Color ramps in the sidecar are synthesized panel previews, not new application tokens.

### Primary
- **Monochrome action** (`primary`, `primary-foreground`): stock Knowns action pair. `kn-accent` resolves to this primary, without a lime override.
- **Local utility action** (`key`, `key-ink`): retained app utility roles, including the focus-revealed skip link. Do not substitute these for the entire Knowns palette.
- **Ring** (`ring`): standard control focus. `focus` remains a distinct app role.

### Secondary
- **Recovery coral** (`error`): app error copy. Knowns Alert, Badge and StatusDot retain semantic danger, warning and success treatments; the green live badge is a status, not a brand accent.

### Neutral
- **Near-black page** (`page`), **local ink** (`body`), **secondary ink** (`dim`), **layer** (`layer`): application-level text and backgrounds.
- **Transparent field and raised state** (`field`, `raised`), **hairline** (`rule`): local grouping and interaction feedback.
- **Glass, toolbar and highlights** (`glass`, `toolbar`, `glass-hi`, `glass-shadow`): translucent companion, menus, transport and depth.
- **Knowns semantic roles** (`foreground`, `background`, `card`, `card-foreground`, `muted`, `muted-foreground`, `border`, `input`): standard component appearance.
- **ASCII roles** (`ascii-accent`, `ascii-skeleton`, `ascii-glyph`, `ascii-surface`, `ascii-flash`): neutral loading/reveal treatments.
- The screen stays black and explicitly preserves dark Knowns colors even when the surrounding app is light.

**The Stock Controls Rule.** Keep Knowns' monochrome roles intact; use translucent local surfaces around controls rather than recoloring every component.

## Typography

**Body Font:** Local Onest, with Noto Sans SC and platform sans fallbacks. The root declares (16px), line-height (1.5), while body text resolves to (15px). Onest's variable declaration covers weights (100–900).
**Display Fonts:** Bad Script for Russian; Playwrite AU SA for English; LXGW WenKai TC for Chinese, with Noto Sans SC fallback. These are the landing question's fonts, not replacements for normal control text.
**Mono Font:** Geist Mono with ui-monospace and monospace fallbacks for time and gain.

- **Landing question:** exactly two intentional lines. Russian: “Что сегодня” / “посмотрим?”; English: “What are we” / “watching today?”; Chinese: “今天一起” / “看什么？”. No landing subtitle is rendered. Frontmatter contains each language's actual desktop type treatment.
- **Phone question:** below (680px), Russian uses `clamp(40px,11vw,54px)`, English `clamp(24px,6.4vw,38px)`, Chinese (48px). Language-specific rules supersede the older general heading selectors still present in the stylesheet.
- **Dialog title:** (21px), weight (550), tracking (-0.025em), line-height (1.25). Admission titles are (24px).
- **Directory title:** responsive (24–32px), medium weight and tight tracking. Room-card titles use (17px), line-height (1.4).
- **Controls and metadata:** ordinary Onest; hero actions (17px), room copy typically (12–14px), muted metadata (11–13px). Transport time uses tabular figures in Geist Mono. Standard Knowns controls retain their own component scale.

## Layout

The web masthead is (80px), maximum width (1200px), horizontal padding (40px), wordmark width (180px). The hero workspace is centered, width `min(840px,100%)`, with vertical padding (72px). Its question and two actions sit directly over the viewport film. The start action opens a creation dialog; source selection and URL entry are inside that task, not a permanent landing console. Language Menu shows only the current code (RU, EN or 中文); ThemeToggle sits beside it. Room settings are hidden from the landing chrome.

The first home stage has minimum height `calc(100dvh - 80px)`. Discovery summary sits near its bottom, with wrapping live badges and a link to the catalogue. The catalogue is capped at (1180px), separated by a hairline, with padding (64px 0 100px). Public cards form three columns with gap (20px), two at widths up to (900px), one at widths up to (680px) with gap (16px). Preview media uses (16:9).

The room is capped at (1440px), width `calc(100% - 64px)`. Its grid uses a flexible player plus companion width (320px), gap (18px). The companion is positioned to fill the right edge of that grid and scrolls its inner content. At widths up to (1100px), room inset is (56px), companion width (290px), gap (14px). At widths up to (900px), the companion moves below the player as a relative panel, height (360px). The base screen remains (16:9), with contained video.

At widths up to (680px), the masthead is (72px), final horizontal inset (16px), wordmark (124px), and hero actions stack with minimum width (220px). The room inset is (40px), companion height is `clamp(300px,44dvh,380px)`, and primary playback targets become (44px). Resync, cinema and fullscreen move into a real Menu. Dialogs remain centered and fit within `calc(100% - 24px)`; the settings Sheet remains a right-edge task, width `min(400px,100vw)`. Below (350px), in-room wordmark and secondary metadata compress further.

The separate desktop room fills its local window with a (64px) draggable titlebar, logo width (138px), source/queue rail (260px), flexible stage column with minimum width (280px), and conversation column (328px). The centre has a (54px) source heading, flexible black stage with minimum height (160px), and local transport. At widths up to (1180px), columns become (220px / minmax(260px,1fr) / 300px); up to (960px), (200px / minmax(260px,1fr) / 280px); up to (850px), (180px / minmax(220px,1fr) / 260px). The 800px layout stays a desktop three-column workspace. Narrow states reduce decorative metadata and the local video-volume control instead of turning it into the mobile website. Focus mode hides the side rails and reduces titlebar height to (48px).

Desktop local home/admission use a public-room rail plus their own create/join workspace; native room headings stay plain Onest. Local stage bounds are measured with ResizeObserver/window resize and reported to main; the sandboxed WebContentsView is hidden when a local modal would intersect it. The local UI does not render the video into a React component. Main validates content-relative bounds and owns engine navigation. Desktop connection/update setup remains a separate local preferences surface.

Android RoomScreen owns the visible pages, transport and sheets. Compact layout places a width-matched (16:9) stage above chat/queue/people and a native bottom navigation bar. At (600dp) width and above it uses a (76dp) navigation rail and split stage/page workspace. Its native app bar is (64dp), logo (114dp × 24dp), and invite/settings targets (48dp). The existing Main-owned WebView is reparented into the stage; it is hidden on native home/admission routes.

Android short-height mode below (620dp) reduces auxiliary media chrome. With a focused composer and IME height loss above (140dp), the stage becomes (96dp), and transport, voice dock and bottom navigation yield space to editing. Fullscreen hides other native sections and provides exit/play controls over the stage. Back dismisses an existing confirmation, then an owned sheet, then fullscreen, then secondary page; at the root room it asks before leaving. Snapshot refresh must not recreate fields or lose focus, draft or scroll. These source rules are not a final Android runtime result.


## Elevation & Depth

Translucency and background blur carry most depth; borders separate nearby layers. Menus use page mixed at (86%), blur (16px), saturation (140%), inset light and a compact diffuse shadow. The companion uses glass with blur (16px). Transport uses toolbar gray with blur (12px). Dialogs use the same page mix, rounded corners and a backdrop with blur (3px). The edge settings panel uses a (90%) page mix, blur (24px), and a shadow cast to the left. Room cards use glass and blur (20px); hover changes their border over (150ms).

Knowns buttons retain their thin top light, variant shadows and short press feedback. Shared declarations are (180ms), fast (120ms), ease-out `cubic-bezier(.22,1,.36,1)` and ease-in-out `cubic-bezier(.65,0,.35,1)`. Header ThemeToggle uses its circle transition with duration (360ms); desktop setup requests the fade variant. Global base focus is a (2px) ring offset (4px), with component focus rings preserved. Reduced-motion CSS shortens durations to (.01ms), limits animation to one iteration and disables smooth scrolling. Native icon buttons use a real RippleDrawable. The local desktop reduced-motion rule sets transition/animation duration to zero and neutralizes scale. Android uses its animator-enabled setting to decide whether decorative video may run.

## Shapes

Use stock Knowns corners and silhouettes. Button scale runs (7px), (8px), (9px), (10px) from xs to lg; hero actions explicitly use (12px). Viewing surround and companion use (12px), admission surfaces (14px), dialogs and public Cards (16px). Settings Sheet uses its edge geometry. Provider logos are white service symbols, not colored pixel avatars. Light mode inverts those glyph assets in triggers and menus. Participant identity uses the real Avatar component.

## Components

### Buttons and fields

Knowns Button variants supply primary, secondary, ghost and quiet actions with standard monochrome colors, focus and loading behavior. Standard heights are (24/28/32/36px), with coarse-pointer heights (32/36/40/44px); hero and compact playback rules override size only where specified. ConnectedAction supplies real create/copy feedback. Input and InputGroup combine a provider Menu trigger with the URL field in creation tasks. Large field targets become (44px) on phones. Errors use actual Alert, not a decorative empty paragraph. Settings volume uses PreferenceVolume backed by Knowns Slider, not exposed native range styling.

### Navigation and chat

Header Menu is a radio listbox for RU/EN/中文 with trigger width at least (64px), height (36px); ThemeToggle is adjacent. Localization uses reactive root-language observation and translated strings; Chinese fonts are loaded before completing the switch. Room Tabs use the standard underline presentation, switching chat, queue and people. Chat is a real Knowns ChatComposer with a three-row limit, explicit Enter/Shift+Enter semantics, and actual send feedback. Empty content uses Knowns Empty. Player Menu presents the same real resync, cinema and fullscreen controls on phones.

### Cards, badges and live discovery

Public room tiles compose real Knowns Card, CardHeader, CardTitle, CardContent and Badge. The whole tile links to the room. Preview is an approved YouTube thumbnail or a video-glyph fallback; thumbnail load errors keep the fallback usable. The participant Badge overlays the preview; title, source status and join action sit below. SSE `/api/discovery/events` supplies online browser-session counts and public rooms. Loading uses a dither skeleton; unavailable state explicitly reports failure with retry; an empty catalogue offers room creation. Do not substitute fake counts, fabricated activity or unrelated stock thumbnails.

### Room access and settings

Creation defaults to private. SegmentedControl chooses private/public; selecting public reveals a name field and explains that the room enters the directory. RoomSettings is a real right-side Sheet with focus and close behavior. Its access section lets a connected host change visibility/title, shows pending state while awaiting acknowledgement, and reports unconfirmed changes. Guests see read-only explanation. Display name and independent local video/voice volume remain separate settings. Sharing uses a dedicated dialog.

### Playback, voice and loading

The dark stage uses actual Empty, source recovery and standard monochrome controls. Seek, participant gain and local volume use Knowns Slider; protocol toggles use Switch. StatusDot represents connection, Avatar represents participants, and per-person mute preserves its pressed state. ascii-reveal supplies actual dither skeleton/reveal for font and player readiness: stage skeleton now has (48 rows), fast reveal, shimmer disabled, and no artificial presentation delay. Discovery skeletons follow live data state. Font preload settles before the full shell mounts. This task does not replace the controller's verification evidence with a claim based on styling alone.

### Tiles atmosphere

The supplied local Tiles MP4 remains fixed to all viewport edges at height (100dvh), cover-sized and pointer-inert, behind the entire application without a containing frame. Dark mode uses screen blending at opacity (.56); light mode uses multiply at (.66), with their own shades. On desktop-width web rooms above (900px), opacity drops to (.25). This is visual treatment of the original film, not a substituted or recolored asset. Cover may crop the source aspect ratio.

### Separate desktop room

`ui/native/desktop-room.tsx` uses original Knowns Button, Input, Slider, Switch, SegmentedControl, ChatComposer, Avatar, Empty as local application controls. Source/queue remains visible on the left, video and transport centre, chat/composer/voice on the right. Participant mixer and room preferences occupy the right inspector, keeping video visible and the chat draft/scroll mounted. Input and scroll state persist across (500ms) presentation snapshots. Transport pending feedback does not invent playback success. Seek preserves the version captured when the gesture starts. Desired per-peer gain and mute compose together and serialize until acknowledged, so a stale poll cannot reset a rapid gain→mute→unmute sequence.

The renderer uses a narrow local preload API for commands, stage bounds, own-room sharing, app settings and fullscreen. The remote engine has no privileged IPC. Commands are validated against the v1 bridge and existing controller/server authority; accepted/pending is not authoritative server confirmation. Command errors persist until a new action or dismissal. Shortcuts skip editable, menu, dialog and slider focus. This is a separate local client, not an embedded screencast of web-room controls.

### Real Android room

RoomScreen is a native FrameLayout with Material navigation, Sliders, TextInputLayout/TextInputEditText, MaterialButton, SwitchMaterial, BottomSheetDialog, MaterialAlertDialog and native progress/status. Chat, queue and people are actual native pages. Source, participant mixing, room preferences, invitation and root Back/leave tasks are native. MainActivity owns the engine WebView, origin guards, permissions, SSL, trusted JS invocation, lifecycle and system share; RoomScreen does not reconfigure those. No remote HTML, JS, media URL or arbitrary backend object is displayed as native field content.

RoomViews supplies activity-backed light/dark themed presentation. Local native text uses resource Onest for RU/EN; its Chinese branch currently chooses platform sans-serif. Shared native-copy and packaged font-coverage work are recorded elsewhere; this method alone does not establish a specific Chinese typeface in final Android rendering. Material inputs have (12dp) corners, outlined style, (16sp) text, minimum height (56dp), padding (16dp 12dp), and up to four lines for multiline fields. Local translucent native surfaces use alpha (0xDF) and corners (16dp). Material icons are actual drawable paths and tinted provider marks; no text glyph substitutes are prescribed. Source-sheet command errors stay on its field, and success closes only after an accepted reply. Lifecycle disposal dismisses owned sheets and detaches, but never destroys the Main-owned engine.

### Native fish and verification boundary

Canonical dark/light films are packaged locally. Desktop atmosphere uses cover video, opacity (.20) with screen blending in dark mode, (.38) with multiply in light mode, plus a (64%) page shade. Android decorates its real view hierarchy with TextureView/MediaPlayer and matching poster, alpha (.18) dark or (.24) light; cover transform preserves source aspect ratio. Reduced motion uses poster/still handling; visibility, fullscreen and detach stop unnecessary ambient work and release resources. Native attach pauses/unloads only the remote website's decorative film, not provider playback or voice.

Actual source Electron composite evidence exists at 1280px and 800px, including the child engine view. Those captures are earlier than the last gear/mixer corrections. A functional executor reports rapid mix 3/3 and RTP on current integration `ca34d71`; the documentation task did not reproduce those runtime checks. Latest Android runtime remains unverified despite an earlier successful working compile. Packaged AppImage/EXE, physical Windows and cross-network checks remain open. Nothing here certifies a production release or Roman's visual acceptance.

## Do's and Don'ts

### Do:
- **Do** retain stock monochrome Knowns controls and translucent local materials.
- **Do** keep the localized question on two intentional lines, with no landing subtitle.
- **Do** show one current language code, the real theme control and live discovery states.
- **Do** preserve the ordinary web layout without attach, and build native presentation through its separate local/native components.
- **Do** preserve native drafts, focus, scroll, desired participant mix and source-version intent across snapshots.
- **Do** distinguish source implementation, earlier composite evidence and remaining native runtime checks.

### Don't:
- **Don't** restore lime overrides, colored provider glyphs, the v5 console or the horizontal room tray.
- **Don't** fabricate online counts, public rooms, thumbnails or successful access changes.
- **Don't** frame or replace the supplied viewport film.
- **Don't** activate native engine-only mode from UA or query parameters, expose privileged APIs to the engine, or treat pending as server success.
- **Don't** imply visual approval, production acceptance, final Android runtime or packaged/physical/cross-network certification.
