const fighters = [
 ['Tatsumaki',0,103,94,18,101,0.22,'#299956','#91f8a7','tatsu'],
 ['Tung Tung Tung Sahur',150,106,112,22,103,0.23,'#a96b3f','#402315','wood'],
 ['Finn',0,83,74,18,87,0.17,'#f5f4ed','#5eb3ef','finn'],
 ['Goku Super Saiyajin 4',500,110,139,26,100,0.29,'#c63552','#f5a943','goku'],
 ['Fluttershy',180,62,94,17,110,0.22,'#ffe083','#ff9fc4','pony'],
 ['Kasane Teto',0,97,82,17,99,0.20,'#eb4269','#464052','teto'],
 ['Konan',350,105,93,18,117,0.24,'#34384e','#9290e7','konan'],
 ['Inosuke',300,92,114,24,83,0.26,'#c99271','#6f87a9','boar'],
 ['Leonard',220,72,148,25,82,0.30,'#81aa44','#d9c169','frog'],
 ['Vovó Gran',250,78,88,19,106,0.19,'#ac8dc8','#d8d5e7','gran'],
 ['Satoru Gojo',450,116,91,20,121,0.21,'#44355f','#e6efff','gojo'],
].map(([name,price,height,hp,damage,reach,recovery,color,accent,kind])=>({name,price,height,hp,damage,reach,recovery,color,accent,kind}));
function drawActor(c,f,x,y,dir,t,pose='idle',phase=0){
 if(drawSprite(c,f,x,y,dir,t,pose,phase))return;
 const {kind:k,color,height:h}=f;
 const {accent}=f;
 const crouch=pose==='duck'?Math.min(1,phase*7):pose==='rise'?Math.max(0,1-phase*7):pose==='low'||pose==='sweep'?1:0;
 const punch=['punch','low','burst'].includes(pose), kick=['kick','air','sweep','push'].includes(pose);
 const swing=pose==='run'?Math.sin(t*23):0;
 const hit=(punch||kick)?Math.sin(Math.PI*Math.min(phase,1)):0;
 const w=({wood:19,goku:42,frog:47,pony:37,boar:35})[k]||24;
 c.save();c.translate(x,y);c.scale(dir,1);
 if(pose==='down'||pose==='lose'){c.rotate(-1.34);c.globalAlpha=.67}
 if(pose==='hurt')c.rotate(-.17);
 if(pose==='dash'){c.fillStyle=k==='gojo'?'#a27aff77':'#e9f57845';c.fillRect(-85,-h*.72,87,12)}
 if(crouch)c.scale(1+crouch*.08,1-crouch*.35);
 if(pose==='jump')c.rotate(-.20+phase*.38);
 if(pose==='land')c.scale(1.08,.84);
 const bob=(pose==='win'?-5:0)+Math.sin(t*5)*1.4;
 function ellipse(x,y,rx,ry,fill){c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill();c.strokeStyle='#10101c';c.lineWidth=2;c.stroke()}
 function limb(points,width,fill){
   c.lineCap='round';c.lineJoin='round';c.beginPath();points.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));
   c.lineWidth=width+4;c.strokeStyle='#10101c';c.stroke();c.lineWidth=width;c.strokeStyle=fill;c.stroke()
 }
 const torso=-h*.55+bob, hip=-h*.34, head=-h*.86+bob, shoulder=torso-6;
 if(k==='konan'||k==='gojo')limb([[-11,shoulder],[-23-Math.abs(swing)*13,hip+10]],17,color);
 if(k==='goku'||k==='pony')limb([[-13,hip],[-32,hip-7],[-43,hip-17+Math.sin(t*8)*7]],7,k==='pony'?accent:color);
 if(k==='finn')ellipse(-13,torso,11,16,'#72bc4b');
 for(const side of [-1,1]){
   const leg=k==='pony'?side*17:side*7;
   const step=side*swing*21;
   const strike=side===1&&kick?hit:0;
   limb([[leg,hip],[leg+step+strike*26,hip*.53-strike*12],[leg+step*1.4+strike*(f.reach||80)*.7,-5-strike*(pose==='sweep'?7:38)]],k==='frog'?10:8,accent);
 }
 ellipse(0,torso,w*.55,h*.235,color);
 if(k==='pony')ellipse(-7,torso+Math.sin(t*12)*5,15,8,'#fff2a7');
 const hx=k==='pony'?20:k==='gran'?5:0;
 const radius=k==='frog'?20:k==='wood'?10:14;
 ellipse(hx,head,radius,radius,k==='gojo'?'#e2b698':color);
 if(['finn','goku','teto','konan','gojo','gran','boar'].includes(k)){
   if(k==='finn') {ellipse(-9,head-12,4,7,color);ellipse(9,head-12,4,7,color);ellipse(4,head+2,10,8,'#edbf9a')}
   if(k==='goku'||k==='gojo'){for(let i=0;i<4;i++)limb([[i*5-11,head-7],[i*6-15,head-19-(i%2)*5]],6,k==='goku'?'#222032':accent)}
   if(k==='teto')for(let i=0;i<3;i++)ellipse(-12-i*3,head+i*7+Math.sin(t*10)*2,7,5,color);
   if(k==='konan'||k==='gran')ellipse(-7,head-8,9,9,accent);
   if(k==='boar'){ellipse(11,head+4,8,5,'#ec9eae');ellipse(-9,head-12,4,5,accent);ellipse(7,head-12,4,5,accent)}
 }
 limb([[hx+3,head],[hx+10,head]],k==='gojo'?6:3,'#202030');
 if(k!=='pony'){
   const forward=punch?hit*(f.reach||82)*.72:kick?-hit*13:0;
   if(k==='konan'&&pose==='burst')for(let i=0;i<5;i++)ellipse(20+hit*(20+i*10),shoulder+i*4-10,5,2,'#eae4f7');
   if(k==='frog'&&pose==='burst')ellipse(15*hit,torso,w*.62,h*.24,color);
   const lift=pose==='win'?35:0;
   limb([[4,shoulder],[14+forward*.5+swing*10,shoulder+12-lift*.4],[20+forward+swing*15,shoulder+5-lift]],8,color);
   if(k==='wood'||k==='gran')limb([[20+forward,shoulder+14],[24+forward,shoulder-24]],5,'#a67b4a');
 }else if(punch)limb([[17,hip],[24+hit*31,hip-8]],8,color);
 c.restore();
}
