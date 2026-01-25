# MOA Bridge Test Scripts

These scripts are for manual testing inside the MOA app webview.

Usage:
- Open a page that loads `moaBridge.min.js` (see `mobile-frontend/index.html`).
- Open the console and paste/execute the script you want.
- Call the exported test helpers from `window.MOA_TESTS`.

Files:
- `file_bridge_test.js`: preview/download/loadFile/fileSelector
- `permission_bridge_test.js`: album/camera/microphone permission checks
- `speech_bridge_test.js`: speech floating init/show/hide/dismiss
- `ticket_verify_test.sh`: SSO ticket verify via curl
