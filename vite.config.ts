import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(({mode})=>{
  const env=loadEnv(mode,process.cwd(),'VITE_');
  let origin='';
  try{const url=new URL(env.VITE_SUPABASE_URL);if(url.protocol==='https:'&&!url.username&&!url.password)origin=url.origin;}catch{/* Missing config keeps the local demo CSP. */}
  return {plugins:[react(),{name:'supabase-csp',transformIndexHtml(html:string){return html.replace("connect-src 'self'",`connect-src 'self' ${origin}`);}}],base:'./',server:{port:5173,strictPort:true}};
});
