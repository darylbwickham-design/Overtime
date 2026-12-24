'use strict';
// Studio camera and Unreal see opposite horizontal axes. Correct print after
// rendering inventory art, within each artwork rectangle, never the whole atlas.
module.exports=function beltPrint({N,finish}){
 if(N!==4096)throw Error('Unexpected master atlas dimensions');
 const pixels=new Uint32Array(finish.buffer,finish.byteOffset,N*N);
 function flip(x,y,w,h){
  for(let j=0;j<h;j++){
   const start=(y+j)*N+x;
   pixels.subarray(start,start+w).reverse()
  }
 }
 flip(0,1536,512,512); // Ground Chalk, both seam and face
 for(let tile=45;tile<=51;tile++)flip(tile%8*512,(tile>>3)*512,512,512);
 for(let i=0;i<64;i++)flip(512+i%8*64,2560+(i>>3)*56,64,56);
 for(const [a,b] of [[4,244],[256,377],[388,506]])flip(512+a,2560+450,b-a,62)
};
