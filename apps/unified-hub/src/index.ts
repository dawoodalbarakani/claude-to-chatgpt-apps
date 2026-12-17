import {createServer} from 'node:http';
const port=Number(process.env.PORT??8787);
const server=createServer((req,res)=>{res.setHeader('content-type','application/json; charset=utf-8');if(req.url==='/health'){res.writeHead(200).end(JSON.stringify({status:'ok',service:'claude-to-chatgpt-unified-hub'}));return;}if(req.url==='/.well-known/studio'){res.writeHead(200).end(JSON.stringify({name:'Claude to ChatGPT Unified Hub',version:'0.1.0',status:'scaffold',mcp:'not-yet-configured'}));return;}res.writeHead(404).end(JSON.stringify({error:'not_found'}));});
server.listen(port,()=>process.stdout.write('Unified hub scaffold listening on :'+port+'\n'));
