// Package-only BC5 tangent noise reduction. Preserve sharp edges and all authored colour.
#include <stdint.h>
#include <cstdlib>
#include <cstring>
#include <algorithm>
#include "blake3.h"
extern "C" __declspec(dllexport) void digest20(const uint8_t *p,size_t n,uint8_t *out){
 blake3_hasher h;blake3_hasher_init(&h);blake3_hasher_update(&h,p,n);blake3_hasher_finalize(&h,out,20);
}
extern "C" __declspec(dllexport) unsigned int packxy(uint8_t* p,int n,int limit){
 unsigned int collapsed=0;
 for(int i=0;i<n;i+=8){
  unsigned char* a=p+i;
  int hi=std::max(a[0],a[1]),lo=std::min(a[0],a[1]);
  if(hi>128+limit||lo<127-limit)continue;
  if(a[0]<=a[1]){
   uint64_t b;memcpy(&b,a,8);b>>=16;
   if((b&(b>>1)&0x492492492492ULL)!=0)continue;
  }
  a[0]=a[1]=128;memset(a+2,0,6);++collapsed;
 }
 return collapsed;
}
