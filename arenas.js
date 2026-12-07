const arenas=[
 ['Fundição de Bronze','#2d1529','#ed753a','forge'],
 ['Pátio das Lanternas','#25233c','#fa779e','court'],
 ['Estação Órbita','#111733','#81beff','space'],
 ['Beco do Neon','#260e33','#eb52ee','neon'],
 ['Ruínas do Eclipse','#3f2232','#f0aa68','ruins'],
 ['Porto da Tormenta','#101f36','#65e2cf','port'],
 ['Mercado de Jade','#113839','#56f6a8','market'],
 ['Templo Invernal','#182946','#c7e8ff','snow'],
 ['Avenida Solar','#432447','#ffcb68','sunset'],
 ['Caverna Prisma','#27154a','#a36aff','crystal']
];
const floor=389;
function drawArena(c,index,t=0,reduced=false,camera=0){
 const [,sky,light,kind]=arenas[index]; const movement=reduced?0:t;
 const grad=c.createLinearGradient(0,0,0,480);grad.addColorStop(0,'#0a0b16');grad.addColorStop(1,sky);
 c.fillStyle=grad;c.fillRect(0,0,960,480);
 function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
 function circle(x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 for(let i=0;i<90;i++)circle(i*83%960,i*47%270,1+i%2*.3,light+'33');
 const sun=718-camera*.19;
 circle(sun,131,94,light+'15');circle(sun,131,81,light+'44');circle(sun,131,61,light+(kind==='ruins'?'ee':'66'));
 if(kind==='ruins')circle(sun-3,128,55,'#17121d');
 function poly(points,fill){
   c.fillStyle=fill;c.beginPath();
   for(const [i,[x,y]] of points.entries())i===0?c.moveTo(x,y):c.lineTo(x,y);
   c.closePath();c.fill();
 }
 for(let i=0;i<15;i++){
   const x=i*92-camera*.28;
   const peak=158+(i*71)%118;
   poly([[x-120,350],[x,peak],[x+145,350]],kind==='snow'?'#576a8c':light+'27');
   if(kind==='snow')poly([[x-31,peak+52],[x,peak],[x+38,peak+49],[x+3,peak+37]],'#bacce3');
 }
 for(let i=0;i<19;i++){
   const x=i*118-28-camera*.84,h=65+(i*127)%124;
   rect(x,386-h,96,h,'#171525');
   if(kind==='space'||kind==='neon')for(let j=15;j<h-8;j+=18)rect(x+13+(j%3)*12,386-h+j,48,3,light+'55');
   if(kind==='forge'){rect(x+34,366-h,16,74,'#332433');circle(x+55,374-h,23,'#694235');circle(x+55,374-h,13,sky);rect(x+8,354,67,17,light+'76')}
   if(kind==='court'){rect(x-6,380-h,109,8,'#4a3148');circle(x+45,346-h,29,light+'30');rect(x+76,401-h,11,23,light+'bf')}
   if(kind==='ruins'){rect(x+19,353-h,20,h+31,'#62414a');rect(x+9,345-h,43,10,'#876051')}
   if(['sunset','space','neon'].includes(kind)){
     rect(x+3,385-h,3,h,light+'66');
     for(let j=13;j<h-10;j+=15)for(let k=0;k<5;k++){
       if((i+j+k)%4!==1)rect(x+12+k*15,385-h+j,7,5,light+(k%2?'94':'42'));
     }
   }
   if(['court','market','snow'].includes(kind)){
     poly([[x-12,378-h],[x+20,344-h],[x+73,344-h],[x+108,378-h]],'#302139');
     poly([[x-12,378-h],[x+20,344-h],[x+75,344-h],[x+103,374-h],[x+17,371-h]],light+'66');
     for(let j=0;j<4;j++)rect(x+12+j*19,401-h,10,28,light+'7e');
   }
   if(kind==='crystal'){
     poly([[x+11,389],[x+29,273-h/2],[x+53,284-h/2],[x+73,389]],'#4b2783');
     poly([[x+11,389],[x+29,273-h/2],[x+44,389]],light+'b0');
   }
   if(kind==='port'){rect(x+10,359,85,20,i%2?'#345365':'#513344');if(i%3===0){rect(x+44,216,7,143,'#527182');rect(x+44,216,103,6,'#527182')}}
 }
 if(kind==='space'||kind==='neon')rect(0,224,960,5,light+'70');
 if(!reduced)for(let i=0;i<32;i++)circle(((i*53+movement*(kind==='court'?52:20))%960),((i*29+movement*29)%372),1.5,light+'57');
 rect(0,floor,960,91,'#11101b');rect(0,floor,960,3,light+'99');
 for(let i=0;i<24;i++){
   const x=i*95-15-camera;
   poly([[x,393],[x+68,393],[x+97,471],[x-25,471]],i%2?'#262031':'#1f1b29');
   rect(x,421,64,2,light+'42');
 }
 rect(0,451,960,2,light+'56');
 for(let i=0;i<42;i++)rect(i*49-camera%49,454,24,4,light+'88');
}
