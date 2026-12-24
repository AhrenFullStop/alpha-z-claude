import os; from texv2 import *
def h2():
    d='raw/ph/hat_cap/textures'; os.makedirs(d,exist_ok=True); s='Military_Male_02'
    Image.open(findx(s,'head','color')).convert('RGB').resize((1024,1024)).save(d+'/hat_cap_diff_1k.jpg',quality=95); Image.open(findx(s,'head','normal')).convert('RGB').resize((1024,1024)).save(d+'/hat_cap_nor_gl_1k.jpg',quality=95); o=np.zeros((1024,1024,3),np.uint8); o[...,0]=255;o[...,1]=225; Image.fromarray(o).save(d+'/hat_cap_arm_1k.jpg',quality=95)
if __name__=='__main__': h2()
