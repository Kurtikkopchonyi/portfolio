"use strict";
const http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const root=__dirname;
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".jpg":"image/jpeg"};
http.createServer((req,res)=>{
  let pathname;
  try { pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname); } catch {res.writeHead(400).end();return;}
  const file=path.resolve(root,"."+ (pathname==="/"?"/index.html":pathname));
  if(!file.startsWith(root+path.sep)||!types[path.extname(file)]||!["GET","HEAD"].includes(req.method)){res.writeHead(404).end();return;}
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404).end();return;}
    res.writeHead(200,{"Content-Type":types[path.extname(file)],"X-Content-Type-Options":"nosniff"});
    res.end(req.method==="HEAD"?undefined:data);
  });
}).listen(Number(process.env.PORT||4173),"127.0.0.1",()=>console.log("Портфолио: http://127.0.0.1:"+Number(process.env.PORT||4173)));
