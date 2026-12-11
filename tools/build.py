import cv2,numpy as np,glob,json
U='/mnt/user-data/uploads/';M='/home/claude/master/'
def ld(k): return cv2.imread(glob.glob(U+k+'*')[0],cv2.IMREAD_UNCHANGED)
master=cv2.imread(M+'Diego world master aligned.png')
def key_light(c):
    f=c.astype(np.float32);mx=f.max(2);sat=f.max(2)-f.min(2)
    a=np.maximum(np.clip((228-mx)/36,0,1),np.clip((sat-35)/30,0,1))
    a=cv2.GaussianBlur(a,(0,0),0.8)
    return np.dstack([c,(a*255).astype(np.uint8)])
def defringe(L):
    c=L[...,:3].astype(np.float32);a=L[...,3].astype(np.float32)/255
    core=(a>0.95).astype(np.float32)
    num=cv2.GaussianBlur(c*core[...,None],(0,0),3);den=cv2.GaussianBlur(core,(0,0),3)[...,None]
    fill=num/np.maximum(den,1e-3)
    w=np.clip((a-0.5)/0.45,0,1)[...,None]
    good=den>0.02
    c2=np.where(good&(a[...,None]<0.95),c*w+fill*(1-w),c)
    return np.dstack([np.clip(c2,0,255).astype(np.uint8),L[...,3]])
def grade(L,ref=master,region=None,amt=1.0):
    a=L[...,3]>200 if region is None else region
    if a.sum()<500: return L
    lab=cv2.cvtColor(L[...,:3],cv2.COLOR_BGR2LAB).astype(np.float32);rl=cv2.cvtColor(ref,cv2.COLOR_BGR2LAB).astype(np.float32)
    out=lab.copy()
    for ch in range(3):
        ms,ss=lab[...,ch][a].mean(),lab[...,ch][a].std()+1e-3;mt,st=rl[...,ch][a].mean(),rl[...,ch][a].std()
        t=(lab[...,ch]-ms)*(st/ss)+mt;out[...,ch]=lab[...,ch]*(1-amt)+t*amt
    c=cv2.cvtColor(np.clip(out,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR)
    return np.dstack([c,L[...,3]])
def grain(L,amp=3.0,seed=0):
    c=L[...,:3].astype(np.float32);g=np.random.default_rng(seed).normal(0,1,c.shape[:2]).astype(np.float32)
    g=cv2.GaussianBlur(g,(0,0),0.7);g/=g.std()
    return np.dstack([np.clip(c+g[...,None]*amp,0,255).astype(np.uint8),L[...,3]])
H,W=1536,1024
# --- layers
clouds=defringe(ld('ba8e8edf'));mount=defringe(ld('c90732e6'))
lake=key_light(ld('9b1cd9d2'))
_ys=np.where(lake[...,3].max(1)>100)[0][0]
_f=np.ones(H,np.float32);_f[_ys:_ys+18]=np.linspace(0,1,18);lake[...,3]=(lake[...,3]*_f[:,None]).astype(np.uint8);shore=key_light(ld('b3899f28'))
clear=key_light(ld('771cef38'))
_old=ld('d67feef5')[...,3]
# clearing's top edge = the approved clearing's top edge, so no shore rocks are duplicated in this layer
_top=np.array([ (np.where(_old[:,x]>128)[0][0] if (_old[:,x]>128).any() else H) for x in range(W)],np.float32)
_top=cv2.GaussianBlur(_top.reshape(1,-1),(0,0),6).ravel()
_yy=np.arange(H)[:,None].astype(np.float32)
_cut=np.clip((_yy-_top[None,:])/18,0,1)
clear[...,3]=(clear[...,3]*_cut).astype(np.uint8)
# shore: everything hidden behind the clearing becomes plain dark painted ground (no second stream / Om)
_hide=np.clip((_yy-(_top[None,:]+14))/40,0,1)[...,None]
_sb=cv2.GaussianBlur(shore[...,:3],(0,0),14).astype(np.float32)*0.75
shore[...,:3]=(shore[...,:3]*(1-_hide)+_sb*_hide).astype(np.uint8);trunk=defringe(ld('eee39185'))
fg=key_light(ld('a725900b'));frame=defringe(ld('f3cea77b'))
jag=cv2.imread(M+'layers/06 jaguar.png',cv2.IMREAD_UNCHANGED)
# --- sky: master pixels where open sky, GPT sky (graded) under clouds and below ridge
gsky=ld('ba93dc2b')
ca=clouds[...,3].astype(np.float32)/255;ma=mount[...,3].astype(np.float32)/255
below=np.zeros((H,W),np.float32)
for x in range(W):
    col=np.where(ma[:,x]>0.5)[0]
    if len(col): below[col.min():,x]=1
below[1000:]=1
occ=np.maximum(cv2.dilate(ca,np.ones((9,9),np.uint8)),cv2.dilate(below,np.ones((15,15),np.uint8)))
occ=cv2.GaussianBlur(occ,(0,0),6)
openreg=occ<0.05
gs=grade(np.dstack([gsky,np.full((H,W),255,np.uint8)]),region=openreg)[...,:3]
sky=(master*(1-occ[...,None])+gs*occ[...,None]).astype(np.uint8)
# continue the aurora below the ridge by mirroring the band above it (hidden behind the mountains at rest)
ridge=np.full(W,H,int)
for x in range(W):
    col=np.where(ma[:,x]>0.5)[0]
    if len(col): ridge[x]=col.min()
ridge=cv2.GaussianBlur(ridge.astype(np.float32).reshape(1,-1),(0,0),8).ravel().astype(int)
sk=sky.copy()
for x in range(W):
    r=ridge[x]-6
    for i in range(260):
        y=r+i
        if y>=H or r-1-i<0: break
        t=min(1,i/220)
        sk[y,x]=(sky[r-1-i,x]*(1-t)+sky[y,x]*t).astype(np.uint8)
sky=sk
sky=np.dstack([sky,np.full((H,W),255,np.uint8)])
# grade others to master within their own visible region
layers={'clouds':grade(clouds,amt=.85),'mountains':grade(mount),'lake':grade(lake),'shore':grade(shore,region=(shore[...,3]>200)&(_yy<_top[None,:])),
 'jaguar':jag,'clearing':grade(clear),'trunk':grade(trunk),'foreground':grade(fg,amt=.8),'frame':grade(frame,amt=.8)}
def desat(L,k,dk=1.0):
    h=cv2.cvtColor(L[...,:3],cv2.COLOR_BGR2HSV).astype(np.float32);h[...,1]*=k;h[...,2]*=dk
    return np.dstack([cv2.cvtColor(np.clip(h,0,255).astype(np.uint8),cv2.COLOR_HSV2BGR),L[...,3]])
layers['mountains']=desat(layers['mountains'],.72,.9);layers['frame']=desat(layers['frame'],.7,.85);layers['foreground']=desat(layers['foreground'],.8,.9)
layers={k:(grain(v,2.5,i) if k!='jaguar' else v) for i,(k,v) in enumerate(layers.items())}
layers={'sky':sky,**layers}
# --- bottom padding: opaque lower layers continue into darkness; front layers fade
PAD=720
dark=np.array([12,9,7],np.float32)  # BGR near-black blue
out={}
for k,L in layers.items():
    P=np.zeros((H+PAD,W,4),np.uint8);P[:H]=L
    if k in('shore','clearing','trunk'):
        # fade the last 320 rows of the layer into near-black, then solid near-black with grain
        r=np.linspace(0,1,320)[:,None,None]**1.3
        P[H-320:H,:,:3]=(P[H-320:H,:,:3]*(1-r)+dark*r).astype(np.uint8)
        g=np.random.default_rng(9).normal(0,1.6,(PAD,W,1)).astype(np.float32)
        P[H:,:,:3]=np.clip(dark+g,0,255).astype(np.uint8);P[H:,:,3]=255
    if k in('foreground','frame'):
        f=np.ones(H+PAD,np.float32);f[H-160:H]=np.linspace(1,0,160);f[H:]=0
        P[...,3]=(P[...,3]*f[:,None]).astype(np.uint8)
    out[k]=P
order=['sky','clouds','mountains','lake','shore','jaguar','clearing','trunk','foreground','frame']
import os;os.makedirs('/home/claude/world/layers',exist_ok=True)
for i,k in enumerate(order):
    L=cv2.resize(out[k],(1920,int((H+PAD)*1920/W)),interpolation=cv2.INTER_LANCZOS4)
    cv2.imwrite(f'/home/claude/world/layers/{i:02d}_{k}.png',L)
print('ok')
