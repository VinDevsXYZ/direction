# wind ripples: narrow band of waves with a little spread in direction, so crests wander, fork and end the way they do in sand
import numpy as np,cv2
N=2048;W=12.;q=np.random.default_rng(7);f=np.fft.fftfreq(N,W/N);X,Y=np.meshgrid(f,f)
def comp(k0,dk,ang,da,seed):
    r=np.hypot(X,Y)+1e-9;t=np.arctan2(Y,X);a=np.exp(-((r-k0)/dk)**2/2);d=(t-ang+np.pi)%(2*np.pi)-np.pi;a=a*np.exp(-(d/da)**2/2)
    return np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).normal(size=(N,N)))*a)      # one sided: gives phase as well as height
z=comp(1.55,.17,np.radians(74),.15,1);z/=np.abs(z).std()+1e-9;ph=np.angle(z);am=np.abs(z);am=am/am.mean()
u=(ph/(2*np.pi))%1                                              # long gentle face, short steep one
prof=np.where(u<.68,(1-np.cos(np.pi*u/.68))/2,(1+np.cos(np.pi*(u-.68)/.32))/2)
h=(prof-.5)*np.clip(am,.18,1.25)**.55
z2=comp(4.4,.8,np.radians(80),.30,3);z2/=np.abs(z2).std();h+=.060*np.cos(np.angle(z2))*np.clip(np.abs(z2),0,1.4)*.8   # small ones riding on the big
def pn(lo,hi,s):
    r=np.hypot(X,Y);a=np.where((r>1/hi)&(r<1/lo),1/np.maximum(r,1e-6)**1.2,0);v=np.fft.ifft2(np.fft.fft2(np.random.default_rng(s).normal(size=(N,N)))*a).real;return v/v.std()
h=h*(1+.16*pn(.8,6,5))+.05*pn(.3,3,6)
F=np.fft.fft2(h);h=np.fft.ifft2(F*np.exp(-(np.hypot(X,Y)/38)**2)).real;h=(h-h.min())/(h.max()-h.min());print(h.mean(),h.std())
v=cv2.resize(h,(1536,1536),interpolation=cv2.INTER_AREA);cv2.imwrite('web/rip.webp',(v*255+.5).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,84]);import os;print(os.path.getsize('web/rip.webp')//1024,'KB')
gx=np.roll(h,-1,1)-np.roll(h,1,1);gy=np.roll(h,-1,0)-np.roll(h,1,0);k=.07/(2*W/N);s=np.clip(.45+(-gx*k*.5-gy*k*.9)*1.6,0,1);cv2.imwrite('out/rip.png',cv2.resize(s,(1000,1000))*255)
