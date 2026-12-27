import numpy as np
# the jaw opens where it really does: about the joint in front of the ear
PIV=np.array([0.,45.,-55.]);A_=np.radians(13)
def low(v):
    q=np.asarray(v)-PIV;c,s=np.cos(A_),np.sin(A_);return np.stack([q[...,0],q[...,1]*c-q[...,2]*s,q[...,1]*s+q[...,2]*c],-1)+PIV
def lowd(v):return low(np.asarray(v)+PIV)-low(PIV)
