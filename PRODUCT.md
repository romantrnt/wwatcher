# Product

<!-- impeccable:product-schema 1 -->

## Platform
adaptive: web, native Android, local Electron desktop for Linux/Windows

## Users
Friends watching videos together. Russian, English and Simplified Chinese interfaces.

## Product Purpose
Create a private or public room, invite friends, watch synchronized video and talk.

## Operating Context
The ordinary web interface and separate native room clients share the existing room, identity, media and voice engine. They do not share the remote website as their visible room UI. No public deployment changed. The saved native UI checkpoint is `4e3643bd1c858ca9e6c7089e28746920e907abdd`; the current reported functional integration is `ca34d71`.

Desktop owns a local React/Knowns workspace around a separate sandboxed engine view. Android owns real Material Views pages, source/mixer/settings tasks and Back navigation; its existing Main-owned WebView renders only the video stage. Connection/update setup remains separate. Existing functional and release executors own their integration and packaging responsibilities.

## Capabilities and Constraints
Preserve the existing room protocol, source adapters, invitation gate, queue, chat and independent participant gain/mute. Private rooms are not listed in public discovery; counts and public rooms come from the live engine/server. Never invent activity or successful commands.

`wwatcherClient.attach()` explicitly opts a trusted native engine document into engine-only presentation. Query strings or a UA suffix alone do not enable it. The ordinary website is unchanged without attach. The v1 snapshot/command bridge in `native/ROOM-CLIENT-V1.md` reuses existing controller authority instead of introducing another network/media stack. Native UI receives bounded display data, not media URLs, credentials or voice transport details. A pending accepted command is not an acknowledged server result. Versioned source actions and local input preservation are part of correct UX.

The source Electron workspace has real composite captures at 1280px and 800px with the engine's video included. These earlier captures predate the final gear/mix corrections. The functional executor reports fast mix 3/3 and RTP confirmation on `ca34d71`; this is not an independent fresh runtime run by the design documenter. Latest Android runtime remains unverified; only a previous working compile is established. Packaged AppImage/EXE, physical Windows and cross-network acceptance remain open. This checkpoint is not Roman's visual approval, a finished production acceptance or a public release.

## Brand Commitments
Almost-black translucent surfaces; original monochrome Knowns controls on React surfaces and native Material controls on Android. Onest for ordinary Cyrillic/Latin interface text; shared RU/EN/中文 native copy. The website's handwritten two-line question uses Bad Script (RU), Playwrite AU SA (EN), LXGW WenKai TC (ZH). These landing display choices do not prescribe native room headings.

Exact supplied dark/light Devault fish films cover each application's background, with local posters and reduced-motion handling. Supplied wordmark and white provider marks remain. Native package assets derive from canonical assets. There is no landing settings menu or subtitle on the web; one current-language code and direct theme toggle sit in its header. Live public-room discovery stays below the first web viewport.

## Product Principles
- Keep the web room's player/companion composition and discovery intact unless native attach is explicitly invoked.
- Desktop uses a permanent source/queue rail, separate engine stage and persistent conversation/voice column.
- Android uses native chat, queue and people pages; compact bottom navigation and expanded rail adapt the workspace.
- Preserve drafts, focus, scroll and source edits across snapshots; pending controls must not claim server success.
- Per-person gain and mute compose as one desired mix rather than overwriting each other on stale snapshots.
- Private is default. Only explicit publication exposes a room to discovery.
- Use one locale at a time, real loading/error states and platform-appropriate task surfaces.
- Keep the exact visual assets without fake activity, artificial waiting or unsupported acceptance claims.
