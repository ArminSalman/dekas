const fs = require('node:fs');
const sharp = require('sharp');
const mark = fs.readFileSync('assets/brand/mark.svg','utf8').replace(/^\uFEFF/,'');
const inner = mark.replace(/<svg[^>]*>/,'').replace('</svg>','');
const icon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="23" fill="#282522"/><g transform="translate(9 9) scale(.82)">'+inner+'</g></svg>';
const square = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#282522"/><g transform="translate(9 9) scale(.82)">'+inner+'</g></svg>';
const adaptive = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g transform="translate(18 18) scale(.64)">'+inner+'</g></svg>';
const notification = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="white" d="M74 8h13a3 3 0 0 1 3 3v51a36 36 0 1 1-18-31V16a8 8 0 0 1 2-8Z"/></svg>';
async function render(svg, size, file) { await sharp(Buffer.from(svg)).resize(size,size).png().toFile(file); }
async function main(){
 fs.writeFileSync('assets/brand/icon.svg',icon);
 for(const f of ['public/dekas-mark.svg','web/public/dekas-mark.svg']) fs.writeFileSync(f,mark);
 fs.writeFileSync('web/app/icon.svg',icon);
 fs.writeFileSync('public/dekas-icon.svg',icon);
 await render(mark, 256, 'mobile/assets/dekas-mark.png');
 await render(square, 1024, 'mobile/assets/icon.png');
 await render(adaptive, 1024, 'mobile/assets/adaptive-icon.png');
 await render(mark, 512, 'mobile/assets/splash.png');
 await render(notification, 96, 'mobile/assets/notification.png');
 await render(icon, 256, 'assets/brand/icon.png');
 await render(icon, 180, 'web/app/apple-icon.png');
 const sizes=[16,24,32,48,64,128,256];
 const images=await Promise.all(sizes.map(s=>sharp(Buffer.from(icon)).resize(s,s).png().toBuffer()));
 const header=Buffer.alloc(6+16*sizes.length); header.writeUInt16LE(1,2); header.writeUInt16LE(sizes.length,4); let offset=header.length;
 sizes.forEach((s,i)=>{const at=6+i*16;header[at]=header[at+1]=s===256?0:s;header.writeUInt16LE(1,at+4);header.writeUInt16LE(32,at+6);header.writeUInt32LE(images[i].length,at+8);header.writeUInt32LE(offset,at+12);offset+=images[i].length});
 fs.writeFileSync('assets/brand/dekas.ico',Buffer.concat([header,...images]));
}
main().catch(e=>{console.error(e);process.exitCode=1});
