// Optional: shares the schedule across devices. Run with:  node server.js
const http = require("http"), fs = require("fs"), path = require("path");
const PORT = process.env.PORT || 3000, DB = path.join(__dirname, "data.json");
const TYPES = { ".html":"text/html", ".css":"text/css", ".js":"text/javascript", ".json":"application/json" };
http.createServer((req, res) => {
  const url = req.url.split("?")[0];
  if (url === "/api/data") {
    if (req.method === "GET") {
      if (!fs.existsSync(DB)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "Content-Type":"application/json" }); return res.end(fs.readFileSync(DB));
    }
    if (req.method === "POST") {
      let body = ""; req.on("data", c => { body += c; if (body.length > 5e6) req.destroy(); });
      req.on("end", () => { try { JSON.parse(body); fs.writeFileSync(DB, body); res.writeHead(204); } catch (e) { res.writeHead(400); } res.end(); });
      return;
    }
  }
  const file = path.join(__dirname, url === "/" ? "index.html" : url);
  if (!file.startsWith(__dirname) || path.basename(file) === "data.json" || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end("Not found"); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log("Halden Studio running at http://localhost:" + PORT));
