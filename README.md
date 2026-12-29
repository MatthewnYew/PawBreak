# PawBreak
A focus timer for desk workers who tend to dismiss break reminders. Each completed break adds a cat to a personal gallery.

## Run
Open PawBreak.html for a quick preview. For notifications use npm run dev (Python 3 and npm required) and open http://127.0.0.1:5173. No packages to install. Run npm test with Node 20+ and npm run build to refresh the portable preview.

## Demo
Enable alerts, choose 10s demo, start focus and switch tabs. Return via the notification or tab. Follow the break prompt and collect the cat. Demo cats count toward the gallery only. Try pause, reload and resume.

## Architecture
Static HTML, CSS and ES modules. The deadline and collection live in localStorage. Cataas /cat?json=true supplies an ID for /cat/{id}. No API key. Network errors use the bundled illustration. Saved photo IDs need connectivity for display. Background throttling and system settings may delay or suppress alerts. Keep the tab open. Sound may require interaction after a reload.

## Deploy
Publish the public directory on an HTTPS static host with no build command. Smoke-test the demo with notifications allowed and denied, then repeat with Cataas offline. Confirm a real cat survives reload before presenting.
