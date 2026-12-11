import cv2,numpy as np,glob,sys
F={'sky':.45,'clouds':.55,'mountains':.75,'lake':.9,'shore':1.0,'jaguar':1.0,'clearing':1.15,'trunk':1.3,'foreground':1.5,'frame':1.7}
files=sorted(glob.glob('layers/*.png'));L=[(f.split('_',1)[1][:-4],cv2.imread(f,cv2.IMREAD_UNCHANGED)) for f in files]
S=1920/1024;C0=415.25;WH=1080
def render(c,skip=()):
    out=np.zeros((WH,1920,3),np.float32)
    for k,img in L:
        if k in skip: continue
        o=(C0+(c-C0)*F[k])*S;y0=int(round(o))
        crop=np.zeros((WH,1920,4),np.uint8);a0=max(0,y0);a1=min(img.shape[0],y0+WH)
        if a1>a0: crop[a0-y0:a1-y0]=img[a0:a1]
        a=crop[...,3:4].astype(np.float32)/255;out=out*(1-a)+crop[...,:3]*a
    return out.astype(np.uint8)
if __name__=='__main__':
    for c in [180,415.25,650,900,1150]:
        cv2.imwrite(f'f_{int(c)}.jpg',render(c),[cv2.IMWRITE_JPEG_QUALITY,88])
    land=render(C0,skip=('jaguar',));cv2.imwrite('landing_nojag.png',land)
    m=cv2.imread('/home/claude/master/Diego world master aligned.png');mw=cv2.resize(m,(1920,2880))[int(C0*S):int(C0*S)+1080]
    cv2.imwrite('land_vs_master.jpg',np.vstack([cv2.resize(mw,(960,540)),cv2.resize(render(C0),(960,540))]))
