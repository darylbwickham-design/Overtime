"""Exercise the production reservation code with a simulated clock and inventory.

Run with Python 3 from a VS x64 tools prompt or with VS 2022 Community installed.
This is a deterministic logic test, not a running Unreal world or a thread stress test.
"""
from pathlib import Path
import os
import shutil
import subprocess
import tempfile

private = Path(__file__).resolve().parents[1] / "Source/Highwater/Private"
src = (private / "MineHead.cpp").read_text()
for machine in ("FieldStand", "SteamBase"):
    init = (private / (machine+".cpp")).read_text().split("::BeginPlay()\n{",1)[1].split("\n}",1)[0]
    assert "SetRecipe(" not in init, machine + " must start unconfigured"
assert "SetRecipe(Choices[0])" in src
service=src[src.index(' const bool BufferNext='):src.index('\n}',src.index(' const bool BufferNext='))]
finish=src.split('Factory_ProductionCycleCompleted(float Rate)\n{')[1].split(' Super::Factory_ProductionCycleCompleted')[0]
test=r"""
using int32=int;
extern "C" int printf(const char*, ...);
struct FPlatformAtomics {
 static int InterlockedAdd(int* n,int v){int old=*n;*n+=v;return old;}
 static int InterlockedExchange(int* n,int v){int old=*n;*n=v;return old;}
 static int InterlockedCompareExchange(int* n,int v,int e){int old=*n;if(old==e)*n=v;return old;}
};
struct AHWFieldDrill{};
enum {RA_Infinite=-1};
struct Node {int left=-1,debited=0;int GetResourceAmount(){return left;}int ExtractResource(int n){if(left>=0)left-=n;debited+=n;return n;}};
namespace HWMine {bool Enough(Node* n,int amount){return n->left<0||n->left>=amount;}}
struct FInventoryStack{int Amount=0,ItemClass=1;};
template<class T>struct TArray{int count=0;void Emplace(int n,int){count+=n;}};
struct Inventory {int count=0,cap=100;int GetNumItems(int){return 0;}bool HasEnoughSpaceForStacks(TArray<FInventoryStack> s){return count+s.count<=cap;}};
struct Plan {FInventoryStack product[1]={{1,1}}; auto& GetProducts(){return product;}struct Empty{FInventoryStack* begin() const{return nullptr;}FInventoryStack* end() const{return nullptr;}};Empty GetIngredients(){return {};}};
struct Drill {
 int ChargeInDrill=0,progress=0,total=0,stalls=0;bool drive=true,paused=false,portable=true;
 Inventory out;int ReservedOre(){return ChargeInDrill;}
 void ReleaseDrill(bool){ChargeInDrill=0;}
 bool IsProductionPaused(){return paused;}bool HasPower(){return drive;}
 template<class T>bool IsA(){return portable;}
 void service(Node* N){
 const int Amount=1;const bool Dry=true;Inventory *mOutputInventory=&out,*mInputInventory=nullptr;Plan plan;Plan* Recipe=&plan;
 SERVICE
 }
 void finish(){
 FINISH
 }
};
#define CHECK(c) if(!(c)){printf("check failed line %d\n",__LINE__);return 1;}
int main(){
 int cycles[]={3000,1500,750},counts[]={1,2,4,8};
 for(int cycle:cycles)for(int count:counts)for(int jitter=0;jitter<2;jitter++){
  Node node;Drill heads[8];int baseline=0;
  for(int t=0;t<60000;t++)for(int i=0;i<count;i++){
   auto& h=heads[i];if(t==0||t%250==(jitter?i*31:0))h.service(&node);
   if(!h.ReservedOre()){h.stalls++;continue;}
   if(++h.progress==cycle){h.progress=0;++h.total;++h.out.count;h.finish();if(!h.ReservedOre())h.stalls++;}
  }
  for(int i=0;i<count;i++){CHECK(heads[i].stalls==0 && heads[i].total==60000/cycle);baseline+=heads[i].total+heads[i].ReservedOre();}
  CHECK(node.debited==baseline);
  if(jitter)printf("%d drills, %d/min each, no empty reservation between cycles\n",count,60000/cycle);
 }
 Drill h;Node n;h.paused=true;h.service(&n);CHECK(!n.debited);h.paused=false;h.drive=false;h.service(&n);CHECK(!n.debited);
 h.drive=true;h.out.count=99;h.service(&n);h.service(&n);CHECK(n.debited==1);h.finish();h.out.count++;h.service(&n);CHECK(!h.ReservedOre()&&n.debited==1);
 h.out.count=0;h.service(&n);h.service(&n);CHECK(h.ReservedOre()==2);
 Drill finite,peer;Node small;small.left=2;finite.service(&small);finite.service(&small);peer.service(&small);CHECK(finite.ReservedOre()==1&&peer.ReservedOre()==1&&small.left==0);
 finite.finish();peer.finish();finite.service(&small);CHECK(!finite.ReservedOre()&&small.debited==2);
 Drill grid;grid.portable=false;grid.service(&n);grid.service(&n);CHECK(grid.ReservedOre()==1);grid.finish();CHECK(grid.ReservedOre()==0);
 printf("Pause, drive, full stack, emptying, finite node, grid passed\n");
}
"""

test = test.replace(' SERVICE',service).replace(' FINISH',finish)
compiler = shutil.which('cl.exe')
libs = []
if not compiler:
    vc = Path(os.environ['ProgramFiles'])/'Microsoft Visual Studio/2022/Community/VC/Tools/MSVC'
    cc = max(vc.glob('14.*'))
    sdk = max((Path(os.environ['ProgramFiles(x86)'])/'Windows Kits/10/Lib').glob('10.*'))
    compiler = cc/'bin/Hostx64/x64/cl.exe'
    libs = ['/LIBPATH:'+str(path) for path in (cc/'lib/x64',sdk/'um/x64',sdk/'ucrt/x64')]
with tempfile.TemporaryDirectory() as temp:
    work = Path(temp)
    (work/'probe.cpp').write_text(test)
    subprocess.run([compiler,'/nologo','/std:c++20','/O2','/MT','probe.cpp','/link',*libs],cwd=work,check=True)
    subprocess.run([work/'probe.exe'],cwd=work,check=True)
