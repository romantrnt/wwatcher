# Knowns UI in wwatcher

The official MIT registry supplies Action Button (room creation and invite
copying), Button, Slider (video/voice settings), Motion and Spinner.
Source: https://ui.knowns.dev/r/ and https://github.com/knowns-dev/knowns-ui.
ActionButton has a small adaptation for existing ids and translated live
status. The room's non-modal panel is intentionally not Knowns Drawer:
opening it should not block the video. No external runtime CDN is needed.

From a clean checkout: `npm ci`, then `npm run build:knowns`. The prebuilt
JS and CSS are committed because the web server also runs on production
installs which omit development dependencies. Node tests and the browser
smoke don't need to invoke the bundler.
