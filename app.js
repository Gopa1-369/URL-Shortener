import { createServer } from "http";
import { readFile, writeFile } from "fs/promises";
import crypto from "crypto";
import path from "path";
// import { text } from "stream/consumers";

import { url } from "inspector";

const port = 3000;
const DATA_FILE = path.join("data", "link.json");

const serveFile = async (res, filepath, ContentType) => {
  try {
    const data = await readFile(filepath);
    res.writeHead(200, { "Content-Type": ContentType });
    res.end(data);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("404 page not found");
  }
};

const loadLinks = async () => {
  try {
    const data = await readFile(DATA_FILE, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    //may be links.json file not exist

    if (error.code === "ENOENT") {
      //empty object convert in json
      await writeFile(DATA_FILE, JSON.stringify({}));
      return {};
    }
    throw error;
  }
};

const saveLinks = async (links) => {
  await writeFile(DATA_FILE, JSON.stringify(links));
};

const server = createServer(async (req, res) => {
  console.log(req.url);

  if (req.method === "GET") {
    if (req.url === "/") {
      // Serve index.html

      return serveFile(res, path.join("public", "index.html"), "text/html");
    } else if (req.url === "/style.css") {
      // Serve style.css

      return serveFile(res, path.join("public", "style.css"), "text/css");
    } else if (req.url === "/links") {
      const links = await loadLinks();

      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(links));
    } else {
      const links = await loadLinks();
      const shorcode = req.url.slice(1);
      console.log("links red.", req.url);
      if (links[shorcode]) {
        res.writeHead(302, { location: links[shorcode] });
        return res.end();
      }

      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("Shortened URL is not found");
    }
  }

  if (req.method === "POST" && req.url === "/shorten") {
    const links = await loadLinks();

    let body = " ";
    req.on("data", (chunk) => {
      body = body + chunk;
    });

    req.on("end", async () => {
      console.log(body);
      const { url, shortCode } = JSON.parse(body);

      if (!url) {
        res.writeHead(400, { "Content-Type": "text/plain" });
        return res.end("URL is required ");
      }

      //check duplicate data
      //if not shortcode so we make oue own shortcode
      const finalShortCode = shortCode || crypto.randomBytes(4).toString("hex");

      //to check duplicate data we need access of links.json file where or shorcode and url are store

      if (links[finalShortCode]) {
        res.writeHead(400, { "Content-Type": "text/plain" });
        return res.end("Short code already exists.Please choose another  ");
      }

      links[finalShortCode] = url;

      await saveLinks(links);

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: true, shortCode: finalShortCode }));
    });
  }
});

server.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
