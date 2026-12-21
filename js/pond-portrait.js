import { createShader, SX, SY } from './shade.js';

const shade = createShader();
const cache = new Map();

// Source pixels only exist offscreen. Cache each character as a transparent sheet of type.
export function portrait(canvas, name, small=false) {
  const key = name + (small ? '-small' : '');
  canvas.dataset.name = name;
  canvas.width = canvas.height = small ? 160 : 560;
  if (!cache.has(key)) {
    const image = new Image();
    image.src = 'assets/pokemon/'+name.toLowerCase()+'.png';
    cache.set(key,image.decode().then(()=>{
      const cols=small?22:34, rows=cols/2, n=cols*rows;
      const sheet=document.createElement('canvas');
      sheet.width=cols*SX; sheet.height=rows*SY;
      const g=sheet.getContext('2d');
      g.drawImage(image,0,0,sheet.width,sheet.height);
      const pixels=g.getImageData(0,0,sheet.width,sheet.height).data;
      const out={chars:new Uint16Array(n),inks:new Uint8Array(n),rgb:new Uint32Array(n)};
      shade(pixels,cols,rows,1,2,false,out);
      const cw=12;
      sheet.width=sheet.height=cw*cols;
      g.font='bold 21px monospace';
      g.textBaseline='middle';
      // Keep the local hue under each glyph, like the pond's color wash.
      for(let j=0;j<n;j++){
        const x=j%cols,y=Math.floor(j/cols);
        let r=0,b=0,green=0,count=0;
        for(let v=0;v<SY;v++)for(let u=0;u<SX;u++){
          const k=4*((y*SY+v)*cols*SX+x*SX+u);
          if(pixels[k+3]<96)continue;
          r+=pixels[k];green+=pixels[k+1];b+=pixels[k+2];count++;
        }
        if(!count)continue;
        g.fillStyle='rgba('+r/count+','+green/count+','+b/count+','+(.64*count/(SX*SY))+')';
        g.fillRect(x*cw,y*cw*2,cw,cw*2);
      }
      g.lineWidth=3;
      g.strokeStyle='#071429bc';
      for(let j=0;j<n;j++){
        if(!out.chars[j])continue;
        const glyph=String.fromCharCode(out.chars[j]).replace('¯','-');
        const x=j%cols*cw,y=(Math.floor(j/cols)*2+1)*cw;
        g.fillStyle='#'+out.rgb[j].toString(16).padStart(6,'0');
        g.strokeText(glyph,x,y);
        g.fillText(glyph,x,y);
        g.fillText(glyph,x+.55,y);
      }
      return sheet;
    }));
  }
  cache.get(key).then(sheet=>{
    if(canvas.dataset.name===name)canvas.getContext('2d').drawImage(sheet,0,0,canvas.width,canvas.height);
  }).catch(()=>{cache.delete(key);});
}
