import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
const here=import.meta.dirname;
const game=resolve(process.env.LEVEL_LEGENDS_CLIENT ?? resolve(here,'../../../../level-legends/apps/client'));
const output=resolve(here,'../../src/assets/projects/level-legends-profiles');
const {createServer}=await import(pathToFileURL(resolve(game,'node_modules/vite/dist/node/index.js')).href);
await mkdir(output,{recursive:true});
const server=await createServer({
  configFile:false,root:here,cacheDir:resolve(here,'.vite'),publicDir:resolve(game,'public'),
  resolve:{alias:{'@babylonjs/core':resolve(game,'node_modules/@babylonjs/core'),'@babylonjs/loaders':resolve(game,'node_modules/@babylonjs/loaders')}},
  server:{host:'localhost',port:5176,strictPort:true,fs:{allow:[here,resolve(game,'../..')]}},
  plugins:[{name:'photo-export',configureServer(server){
    server.middlewares.use('/__capture',async(req,res)=>{
      const name=new URL(req.url,'http://localhost').searchParams.get('name');
      if(req.method!=='POST'||!['swarm','heavy','mixed'].includes(name)){res.statusCode=400;res.end('Invalid capture');return;}
      try{const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>10*1024*1024){res.statusCode=413;res.end('Capture too large');return;}chunks.push(chunk);}await writeFile(resolve(output,name+'-close.png'),Buffer.concat(chunks));res.end('Saved '+name);}
      catch(error){console.error(error);res.statusCode=500;res.end('Capture failed');}
    });
  }}],
});
await server.listen();server.printUrls();
