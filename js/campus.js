// North-up illustration. Relative positions reference U-M LTP's Central Campus map.
// Coordinates are drawing units, not surveyed locations or accessible directions.
const localTime=new Intl.DateTimeFormat('en-US',{
  timeZone:'America/Detroit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
});
export const campusTime = () => localTime.format(new Date()).split(':').map(Number);
// Only repaint the clock face. The surrounding streets and trees are static.
export function refreshCampusClock(canvas){
 const [hour,minute] = campusTime();
 const c=canvas.getContext('2d');
 c.save();
 c.translate(477,88);
 c.fillStyle='#fff0bd';
 c.beginPath();c.arc(0,0,11,0,2*Math.PI);c.fill();
 for(let j=0;j<12;j++){
  c.fillStyle=j%3?'#bc8856':'#453428';
  c.fillRect(-.75,-10,1.5,j%3?1:2.5);
  c.rotate(Math.PI/6);
 }
 for(const [part,length,weight] of [[(hour+minute/60)/12,5,2.8],[minute/60,8,1.7]]){
  c.save();c.rotate(part*2*Math.PI);c.fillStyle='#163650';
  c.fillRect(-weight/2,-length,weight,length+1.5);c.restore();
 }
 c.fillStyle='#b44d2f';c.fillRect(-1,-1,2,2);c.restore();
}
export function campus(canvas,season){
 const c=canvas.getContext('2d');
 canvas.width=canvas.height=1800;
 c.scale(1.8,1.8);
 const month=Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/Detroit',month:'numeric'}).format(new Date()));
 const snowy=season==='snow'||(!season&&Number(document.querySelector('[data-pond]')?.dataset.snowRows)>0);
 const fall=season==='flock'||(!season&&month>=9&&month<=11);
 const night=season==='stars'||(!season&&document.documentElement.dataset.theme==='dark');
 let seed=1789;
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const circle=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
 function line(points,color,w){
  c.beginPath();c.strokeStyle=color;c.lineWidth=w;c.lineJoin='round';
  for(const [x,y] of points)c.lineTo(x,y);
  c.stroke();
 }
 const grass=snowy?'#dde9e8':fall?'#c4bd78':'#a6c993', paper='#f9edcc', road='#637989';
 rect(0,0,1000,1000,grass);
 for(const [x,y,w,h] of [[0,0,201,1000],[220,0,110,270],[350,0,241,142],[610,0,390,271],[750,349,250,434],[484,812,516,188],[230,441,156,216],[507,298,193,119]]){
  rect(x,y,w,h,snowy?'#cbdade':'#cbd3b4');
 }
 for(let i=0;i<8500;i++)rect(rnd()*1000,rnd()*1000,rnd()*6+1,2,i%2?'#fffadc44':'#37685118');
 const walk=[
 [[214,286],[320,380],[483,509],[604,649],[732,800]],
 [[338,285],[337,430],[483,509],[612,506],[704,504],[887,550]],
 [[212,431],[341,431],[461,431],[483,509],[483,566]],
 [[483,509],[388,568],[320,667],[214,801]],
 [[483,509],[598,425],[710,285]],[[483,509],[482,290],[477,146]],
 [[215,666],[386,666],[557,665],[602,645],[885,644]],
 [[390,430],[390,665],[390,797]],[[557,508],[557,802]],
 [[608,291],[706,420],[706,505]],[[735,526],[735,797]],
 [[219,144],[335,144],[377,123],[487,155],[599,125]],
 [[337,286],[344,199],[469,173],[520,273]],
 [[220,757],[346,757],[472,799]],[[474,800],[474,1010]],
 [[283,833],[417,950]],[[417,833],[283,950]],[[350,835],[350,954]],
 [[475,795],[473,656]],[[324,652],[323,802]],[[337,285],[482,433]]
 ];
 for(const trail of walk){line(trail,'#79966e66',13);line(trail,paper,9)}
 circle(483,509,43,paper);circle(483,509,34,'#bf9175');
 circle(483,509,28,'#f1ddba');
 for(const [points,w] of [
 [[[0,23],[1000,23]],22],[[[0,169],[211,169]],20],[[[0,733],[211,733]],20],
 [[[0,935],[211,935]],19],[[[88,170],[88,729]],21],
 [[[338,0],[338,285]],19],[[[600,0],[600,286]],23],
 [[[780,0],[780,151]],17],[[[890,401],[890,799]],22],
 [[[731,797],[731,1000]],24],[[[472,800],[472,1000]],18],
 [[[213,285],[708,285],[1000,586]],32],[[[214,800],[1000,800]],32],
 [[[213,0],[213,1000]],34]
 ]){
  line(points,'#e7debc',w+9);line(points,road,w);
  c.setLineDash([10,10]);line(points,'#faf1c87a',2);c.setLineDash([]);
 }
 for(const y of [22,167,285,433,665,735,800,940])for(let i=0;i<7;i++)rect(199+4*i,y,2,10,'#d7d9c8');
 for(const x of [337,483,598,733,890])for(const y of [285,800])if(x<706||y===800)for(let i=0;i<7;i++)rect(x,y-14+i*4,10,2,'#d7d9c8');
 function label(text,x,y,deg=0){
  c.save();c.translate(x,y);c.rotate(deg*Math.PI/180);c.textAlign='center';
  c.font='bold 16px monospace';c.lineWidth=5;c.strokeStyle=road;c.strokeText(text,0,5);c.fillStyle='#fffbe8';c.fillText(text,0,5);c.restore();
 }
 label('S STATE ST',213,558,-90);label('N UNIVERSITY AVE',474,285);
 label('S UNIVERSITY AVE',608,800);label('CHURCH ST',890,677,-90);
 label('E WASHINGTON ST',450,23);label('FLETCHER',600,152,-90);
 label('TRANSIT CENTER',803,382,46);
 // Roof ridges, limestone bands, recessed windows and a low southeast shadow.
 function hall(x,y,w,h,style=0,rise=16){
  const [wall,roof,light]=[['#b26c4b','#496577','#718b95'],['#dcb778','#a55840','#cf805a'],['#d9c8a3','#6f8582','#a2aba0'],['#925a44','#455f6a','#6c8388']][style];
  rect(x+8,y+8,w,h+rise,'#304c4740');
  rect(x,y,w,h+rise,'#484f4b');rect(x+2,y+2,w-4,h+rise-4,wall);
  for(let j=0;j<rise-6;j+=10)
   for(let i=5;i<w-5;i+=10){rect(x+i,y+h+j,5,7,'#374e59');rect(x+i,y+h+j,night&&(x+i+j)%3?4:2,night?6:4,'#edc77d')}
  rect(x+1,y+h+rise-4,w-2,2,'#ead8ad');
  rect(x+1,y+1,w-2,h-2,roof);
  rect(x+3,y+3,w-6,h*.45,snowy?'#e6ede9':light);
  rect(x+3,y+h*.49,w-6,2,'#dae0c199');
  for(let i=7;i<w-6;i+=14)rect(x+i,y+3,1,h-6,'#152f4329');
  rect(x+1,y+h-2,w-2,3,'#fae0a4');
  if(w>48)rect(x+w/2-5,y+h+rise-10,10,10,'#573e34');
 }
 for(let x=-18;x<1000;x+=64)if(![174,302,558,750].includes(x))hall(x,-20,55,19,3,6);
 for(let y=50;y<980;y+=96)if(y!==722){hall(4,y,65,43,2);if(y<667)hall(114,y,67,48,1)}
 for(let y=73;y<990;y+=102)if(y<420||y>597)hall(916,y,76,49,2);
 hall(243,54,72,75,2);hall(367,55,61,42);hall(527,58,45,40,1);
 hall(241,322,68,50,2);hall(252,675,50,44,2);
 hall(624,66,68,47,2);hall(673,144,80,89);hall(799,61,97,53,2);
 hall(793,193,115,44,1);hall(843,302,83,48,2);
 hall(775,564,79,41,2);hall(787,660,75,71,1);
 hall(617,537,78,69);hall(626,448,61,32,1);hall(671,676,42,56,2);
 hall(519,323,153,63,0,23);hall(531,314,42,78);hall(605,316,58,72);
 hall(368,321,80,44,0,19);hall(411,357,38,38);
 hall(343,701,35,57);hall(489,698,48,37,2);hall(565,677,62,77,0,20);
 hall(540,842,65,97,1);hall(625,827,66,52);
 hall(776,854,73,85,0);hall(785,951,98,28);
 // Hill Auditorium and Michigan League flank the carillon.
 hall(361,170,67,37,0,22);hall(368,156,53,39,2,17);
 hall(524,167,47,48,0,20);hall(535,124,38,62);
 hall(458,121,40,38,2,16);
 rect(465,64,26,92,'#795b40');rect(465,64,19,92,'#ecd398');
 for(let x=468;x<490;x+=6)rect(x,67,3,9,'#3a4a49');
 for(let y=0;y<4;y++)rect(461+y*2,64-y*5,34-y*4,5,'#b59764');
 circle(477,88,14,'#493d31');circle(477,88,12,'#D3A24D');
 // Angell, the library and their colonnades.
 hall(289,450,87,48);hall(289,572,87,53);hall(346,480,30,102,2);
 hall(271,481,42,98,2,21);hall(431,581,89,48,2,21);
 for(let j=0;j<8;j++){rect(267,494+j*11,6,6,'#fff0c9');rect(439+j*10,627,5,20,'#fff1db')}
 hall(99,748,73,66,3,24);hall(143,723,33,91,3,23);hall(117,701,28,59,1,24);
 // Law Quad perimeter and gateways.
 hall(258,831,77,25,3);hall(363,831,79,25,3);hall(255,831,25,92,3);
 hall(421,837,24,60,3);hall(302,941,109,32,3,19);hall(277,926,27,54,3);
 for(const x of [254,327,357,418])hall(x,816,23,30,3,25);
 c.font='900 44px Georgia';c.textAlign='center';c.fillStyle='#163859';c.fillText('M',483,524);
 function tree(x,y,r){
  circle(x+4,y+5,r,'#374c413d');circle(x,y,r,'#305d4a');
  circle(x-1,y-2,r*.87,snowy?'#80a599':fall?'#ba6435':rnd()<.5?'#52865c':'#467657');
  circle(x-3,y-4,r*.61,snowy?'#ebf4eb':fall?'#ebac46':'#78a65c');
  rect(x-4,y-6,3,3,'#e2e9a455');
 }
 for(const [x,y,w,h,n] of [[235,176,84,78,19],[249,394,71,28,8],[391,465,30,36,7],[411,541,33,30,4],[520,442,39,44,7],[505,525,44,26,6],[563,573,30,40,5],[409,679,45,89,9],[295,872,106,49,10],[446,192,63,56,8],[720,451,85,59,10],[761,903,24,87,6],[116,857,69,62,10],[372,104,45,40,4],[692,539,51,62,6]]){
  for(let j=0;j<n;j++)tree(x+rnd()*w,y+rnd()*h,7+rnd()*8);
 }
 for(let i=0;i<26;i++){
  const u=i*36+40;
  if(Math.abs(u-285)>28&&Math.abs(u-800)>28){tree(188,u,8);tree(240,u+4,8)}
  if(u>260&&u<700){tree(u,259,8);tree(u,311,9)}
  if(u>225&&u<872)tree(u,777,8);
 }
 // Small discoveries at 2x zoom. All silhouettes share the same two-unit grid.
 const palette={k:'#233e4b',s:'#69818c',w:'#fff3c9',y:'#ffd34c',r:'#aa5232',b:'#427c98',g:'#266053',t:'#bf905c'};
 function sprite(x,y,rows){
  rows.forEach((row,j)=>{
   for(let i=0;i<row.length;i++){
    const ink=palette[row[i]];
    if(ink)rect(x+i*2,y+j*2,2,2,ink);
   }
  });
 }
 const bike=[
  '........kk..','..kkk....k..','...r.rrrrr..','..krk...rkk.',
  '.k.r.k.rk.rk','k..rrkrk..rk','.k...k..k..k','..kkk....kk.'
 ];
 for(const [x,y] of [[630,630],[676,630],[395,676],[450,745],[524,563],[246,153],[97,848],[818,513]]){
  rect(x+2,y+5,24,7,'#354c493d');
  sprite(x,y,['kkkkkkkkkkkk','kttttttttttk','krrrrrrrrrrk','.k........k.']);
 }
 for(const [x,y] of [[624,421],[354,646],[680,756],[271,152],[635,897]]){
  for(let i=0;i<4;i++)sprite(x+8*i,y+4,['.ss.','s..s','s..s','s..s','s..s']);
  sprite(x+5,y,bike);
 }
 // Print a PCB on the roof beside Shapiro, with four plated pads and a controller.
 sprite(673,690,[
  'gggggggggggggggggg','gyygggyyyyyygggyyg','gyygygyggggygygyyg',
  'ggggygyggggygygggg','gggggyykkkkgyggggg','gyyyyyykkkkgyyyyyg',
  'ggggggykkkkgyggggg','ggggggykkkwgyggggg','ggggygyggggygygggg',
  'gyygygyggggygygyyg','gyygggyyyyyygggyyg','gggggggggggggggggg'
 ]);
 // A tucked-away streamlined student car, a maize nose and a dark canopy.
 sprite(808,157,[
  '......kk......kk....','....bbwwwwwwwwwbbb..','..bbwwwwkkkkbbwwwby.',
  '.bwwwwwksssskkwwwwyy','bbwwwwwkkkkkkwwwbyyy','..bbbbbbbbbbbbbbbyy.',
  '......kk......kk....'
 ]);
 // Coiled water in a little tiled courtyard basin.
 for(const [radius,color] of [[24,'#67786b'],[21,'#e6d8bd'],[17,'#448393'],[14,'#6eb7c0'],[10,'#9ddcdf']])circle(660,200,radius,color);
 rect(647,201,7,2,'#e0f5e8');rect(668,197,6,2,'#e0f5e8');
 sprite(650,177,['....ww....','..ww..ww..','.w..ww..w.','w...bw...w','....bw....','....bw....','....bw....','...wbbw...','..wwwwww..','...stts...','...stts...','..ssssss..']);
 // The west edge of campus has a row of striped storefront awnings.
 for(const y of [110,206,302,398,494,590,686]){
  rect(9,y,55,6,'#483d38');
  for(let i=0;i<9;i++)rect(9+i*6,y-6,6,9,i%2?'#fff3d2':y%192===110?'#b65a41':'#356e76');
 }
 if(!snowy)for(const [x,y] of [[620,701],[840,848],[336,671],[511,208],[56,553],[252,645],[408,379],[902,528],[669,148]]){
  for(let i=0;i<12;i++){
   const a=x+Math.round(rnd()*22),b=y+Math.round(rnd()*12);
   rect(a,b+2,3,4,'#4d7750');rect(a-1,b,5,3,i%2?'#f9de74':'#fff3ce');
  }
 }
 if(night)rect(0,0,1000,1000,'#08244855');
 for(const [x,y] of [[260,265],[362,265],[595,265],[669,265],[259,417],[456,437],[516,530],[444,517],[404,648],[576,651],[729,633],[430,754],[525,752],[251,769],[701,772],[301,919],[399,919],[317,128],[628,227],[706,489]]){
  rect(x,y-11,3,12,'#264153');rect(x-2,y,7,2,'#264153');
  rect(x-3,y-18,9,9,'#264153');rect(x-1,y-16,5,5,'#ffe283');
  if(night){circle(x+1,y-14,14,'#ffd97529');circle(x+1,y-14,8,'#ffde8652');}
 }
 refreshCampusClock(canvas);
}
