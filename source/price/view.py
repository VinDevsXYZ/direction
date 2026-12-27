import os,sys
os.environ['OPENCV_IO_ENABLE_OPENEXR']='1'
import cv2,numpy as np
import OpenEXR
def rd(p):
    c=OpenEXR.File(p).channels();k=next(k for k in c if k.endswith(('RGB','RGBA')));return np.array(c[k].pixels)[...,:3].astype(np.float32)
AI=np.array([[.842479062253094,.0784335999999992,.0792237451477643],[.0423282422610123,.878468636469772,.0791661274605434],[.0423756549057051,.0784336,.879142973793104]])
AO=np.array([[1.19687900512017,-.0980208811401368,-.0990297440797205],[-.0528968517574562,1.15190312990417,-.0989611768448433],[-.0529716355144438,-.0980434501171241,1.15107367264116]])
def agx(c,ex=1,sat=1.25,pw=1.25):
    c=np.maximum(c*ex,1e-10)@AI.T;x=np.clip((np.log2(c)+12.47393)/(4.026069+12.47393),0,1);x2=x*x;x4=x2*x2
    c=15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232
    l=c@np.array([.2126,.7152,.0722]);c=np.maximum(c,0)**pw;l=(c@np.array([.2126,.7152,.0722]))[...,None];c=l+sat*(c-l);return np.clip(c@AO.T,0,1)
if __name__=='__main__':
    ims=sum(rd(p) for p in sys.argv[3:]);o=agx(ims,float(sys.argv[2]));cv2.imwrite(sys.argv[1],(o[...,::-1]*255).astype(np.uint8));print(np.percentile(ims,[1,50,95,99.5]))
