HALDEN STUDIO – smart mirror schedule

RUN (simple): open this folder in VS Code, install "Live Server", click "Go Live".
RUN (shared across devices): install Node.js, open a terminal in this folder, run:  node server.js
  then open http://localhost:3000

FIRST USE
1. Manage tab > add people > "Enrol face" and look at the camera until it says enrolled.
2. Add schedule blocks for "Everyone" or for one person.
3. Mirror tab > Turn on camera. Recognised people see their own schedule plus the studio one.

KIOSK: click "Kiosk mode" (full screen, camera starts). Press Esc to leave.
       Or open  /?kiosk=1  to start in kiosk layout.
BACKUP: Manage tab > Export / Import backup.
Camera only works on localhost or https.

AUTOMATIC MODE
The camera starts by itself when the page opens. Click Allow the first time the browser asks;
Chrome and Edge remember it for localhost. When a face is seen, the schedule shows automatically.
For a door display that needs no clicks at all, start Chrome like this (Windows):
  chrome.exe --kiosk --use-fake-ui-for-media-stream http://localhost:5500/?kiosk=1
