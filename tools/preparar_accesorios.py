"""Accesorios del retrato (20 dic): recorta las ilustraciones del usuario (accesorio-<id>.png sobre la cabeza calva de
la plantilla, fondo verde croma) y las deja en el lienzo de 512 de public/jugadores/, encajadas con la cara a.

  python3 -I tools/preparar_accesorios.py <carpeta con las ilustraciones> public/jugadores

Las ilustraciones de la tanda 1 vinieron en dos encuadres (GRUPO: centro de cejas y ojos medido a mano y escala).
Cinta, diadema y gorra se tiñen (zonas roja, azul y magenta → -1, -2, -3 + sombra + brillo, como el pelo); gafas y
pendiente van con su color. Las gafas finas doradas no se distinguían de la piel: se dibujan con el contorno de los
cristales de las gafas de sol. Hace falta scipy.
"""
import numpy as np, json, sys
from PIL import Image
from scipy import ndimage
ENTRADA, OUT = sys.argv[1], sys.argv[2]
def L(n): return np.array(Image.open(f'{ENTRADA}/accesorio-{n}.png').convert('RGB')).astype(float)
N=512
GRUPO={'g1':((188.3,129.5),0.87),'g2':((254.3,130.8),0.865)}
C_OUT=(255.5,142.0)
def warp(arr, grupo):
    """arr HxWxC float 0-255 -> 512x512xC, mapping by group"""
    (cx,cy),s=GRUPO[grupo]
    # output (X,Y) -> input x = (X-C_OUT[0])/s + cx
    a=1/s; c=cx-C_OUT[0]/s; e=1/s; f=cy-C_OUT[1]/s
    chans=[]
    for k in range(arr.shape[2]):
        im=Image.fromarray(arr[...,k].astype(np.float32),mode='F')
        chans.append(np.array(im.transform((N,N),Image.AFFINE,(a,0,c,0,e,f),resample=Image.BICUBIC)))
    return np.clip(np.dstack(chans),0,255)
def guardar(arr,nombre):
    Image.fromarray(np.clip(arr,0,255).astype(np.uint8),'RGBA').save(f'{OUT}/{nombre}',optimize=False)
def limpiar(m, minimo=30):
    lab,n=ndimage.label(m)
    if n==0: return m
    sz=ndimage.sum(m,lab,range(1,n+1))
    keep=np.isin(lab,1+np.where(sz>=minimo)[0])
    return keep
def tintable(nombre, grupo, zonas_def, fila_max=10000):
    a=L(nombre); r,g,b=a[...,0],a[...,1],a[...,2]
    zon=[]
    for z in zonas_def:
        if z=='rojo': m=(r>110)&(r-g>100)&(r-b>90)&(g<110)
        elif z=='azul': m=(b>100)&(b-r>50)&(b-g>40)
        elif z=='magenta': m=(r>140)&(b>140)&(g<110)&(np.abs(r-b)<70)
        m[fila_max:]=False
        m=limpiar(m,40)
        lab,n=ndimage.label(m)
        if n:
            sz=ndimage.sum(m,lab,range(1,n+1)); mx=sz.max()
            m=np.isin(lab,1+np.where(sz>=0.15*mx)[0])
        zon.append(m)
    union=np.any(zon,0)
    union=ndimage.binary_closing(union,iterations=2)
    union=ndimage.binary_fill_holes(union)
    V=a.max(2); minc=a.min(2)
    contorno=ndimage.binary_dilation(union,iterations=3)&~union&(V<90)
    total=union|contorno
    # asignar cada píxel al de la zona más cercana
    dist=[ndimage.distance_transform_edt(~z) for z in zon]
    idx=np.argmin(np.dstack(dist),2)
    alfa=total.astype(float)
    alfa=ndimage.gaussian_filter(alfa,0.6)*total + 0*alfa  # suave dentro
    alfa=np.maximum(alfa, total*0.999)
    alfa=ndimage.gaussian_filter(total.astype(float),0.7)
    sombra=np.zeros(V.shape)
    for k,z in enumerate(zon):
        sel=total&(idx==k)
        med=np.percentile(V[z],60) if z.any() else 200
        sombra[sel]=np.clip(V[sel]/med,0,1)
    sombra=ndimage.grey_dilation(sombra,size=1)
    brillo=np.clip((minc-70)/110,0,1)*0.8*total
    capas={}
    for k in range(len(zon)):
        m=ndimage.gaussian_filter((total&(idx==k)).astype(float),0.7)*alfa/np.maximum(alfa,1e-3)
        capas[f'accesorio-{nombre}-{k+1}.png']=np.dstack([np.full(V.shape,255.)]*3+[m*255])
    capas[f'accesorio-{nombre}.png']=np.dstack([sombra*255]*3+[alfa*255])
    capas[f'accesorio-{nombre}-brillo.png']=np.dstack([np.full(V.shape,255.)]*3+[brillo*255])
    for k,v in capas.items(): guardar(warp(v,grupo),k)
def principal():
    tintable('cinta','g1',['rojo','azul'],125)
    tintable('diadema','g1',['rojo'],125)
    tintable('gorra','g2',['rojo','azul','magenta'],150)

CAJAS_OREJA=[(64,100),(276,312)]
CAJA_FILAS=(214,258)
principal()


def hsv(a):
    r,g,b=a[...,0],a[...,1],a[...,2]; V=a.max(2); mn=a.min(2); S=(V-mn)/np.maximum(V,1)
    H=np.zeros_like(V); d=np.maximum(V-mn,1e-3)
    H=np.where(V==r,((g-b)/d)%6,np.where(V==g,(b-r)/d+2,(r-g)/d+4))*60
    return H,S,V
def despill(a, alfa):
    a=a.copy(); g=a[...,1]; mx=np.maximum(a[...,0],a[...,2])
    verde=(g>mx+40)
    alfa=alfa*~verde
    a[...,1]=np.minimum(g,mx+10)
    return a,alfa
def sol():
    a=L('gafas-sol'); o=L('gafas-finas'); H,S,V=hsv(a)
    h=min(a.shape[0],o.shape[0]); w=min(a.shape[1],o.shape[1])
    d=np.zeros(V.shape); d[:h,:w]=np.abs(a[:h,:w]-o[:h,:w]).max(2)
    zona=np.zeros(V.shape,bool); zona[108:215,95:415]=True
    lente=((V<90)|((H>170)&(H<230)&(S>0.3)))&(d>40)&zona
    lente=limpiar(lente,200); lente=ndimage.binary_fill_holes(ndimage.binary_closing(lente,iterations=3))
    lab,n=ndimage.label(lente); sz=ndimage.sum(lente,lab,range(1,n+1)); lente=np.isin(lab,1+np.argsort(sz)[-2:])
    cerca=ndimage.binary_dilation(lente,iterations=14)
    plata=(S<0.28)&(V>80)&zona
    marco=plata&(cerca|(np.arange(V.shape[0])[:,None]<175))
    marco=marco&~lente
    gordo=ndimage.binary_erosion(plata,iterations=3)&~ndimage.binary_dilation(lente,iterations=4)
    marco=marco&~ndimage.binary_dilation(gordo,iterations=4)
    m=lente|marco
    lab,n=ndimage.label(ndimage.binary_dilation(m,iterations=1)); sz=ndimage.sum(m,lab,range(1,n+1))
    m=m&np.isin(lab,1+np.where(sz>=0.03*sz.max())[0])
    cont=ndimage.binary_dilation(m,iterations=1)&(V<80)&zona
    m=m|cont
    global SOL_LENTE, SOL_MARCO
    SOL_LENTE, SOL_MARCO = lente, m&~lente
    alfa=ndimage.gaussian_filter(m.astype(float),0.6)
    a,alfa=despill(a,alfa)
    guardar(warp(np.dstack([a,alfa*255]),'g2'),'accesorio-gafas-sol.png')
def pasta():
    a=L('gafas-pasta'); b=L('pendiente'); h=min(a.shape[0],b.shape[0]); w=min(a.shape[1],b.shape[1]); a,b=a[:h,:w],b[:h,:w]
    H,S,V=hsv(a); d=np.abs(a-b).max(2)
    zona=np.zeros(V.shape,bool); zona[95:200]=True
    alfa=np.clip((d-28)/32,0,1)*zona*((V<105)|((H>36)&(H<62)&(S>0.35)))
    m=limpiar(alfa>0.5,25); m=ndimage.binary_dilation(m,iterations=1); alfa=alfa*m
    a,alfa=despill(a,alfa)
    guardar(warp(np.dstack([a,alfa*255]),'g1'),'accesorio-gafas-pasta.png')
def pendiente2():
    a=L('pendiente'); b=L('cinta'); h=min(a.shape[0],b.shape[0]); w=min(a.shape[1],b.shape[1]); a,b=a[:h,:w],b[:h,:w]
    d=np.abs(a-b).max(2); alfa=np.clip((d-30)/30,0,1)
    zona=np.zeros(d.shape,bool)
    for (x0,x1) in CAJAS_OREJA: zona[CAJA_FILAS[0]:CAJA_FILAS[1],x0:x1]=True
    alfa=alfa*zona
    a,alfa=despill(a,alfa)
    m=limpiar(alfa>0.5,6)
    lab,n=ndimage.label(m)
    if n:
        sz=ndimage.sum(m,lab,range(1,n+1)); m=np.isin(lab,1+np.where(sz>=0.3*sz.max())[0])
    m=ndimage.binary_dilation(m,iterations=1); alfa=alfa*m
    guardar(warp(np.dstack([a,alfa*255]),'g1'),'accesorio-pendiente.png')
def finas3():
    a=L('gafas-sol'); V=a.max(2).astype(float)
    lente=SOL_LENTE; marco=SOL_MARCO
    # aro fino alrededor del cristal (2,5 px) + puente y patillas de la montura plateada
    fuera=ndimage.distance_transform_edt(~lente); dentro=ndimage.distance_transform_edt(lente)
    aro=np.clip(3.4-np.abs(fuera-dentro+0.5)*0.9,0,1)
    resto=(marco&~ndimage.binary_dilation(lente,iterations=4)).astype(float)
    resto=np.where(resto>0,1.0,0.0)
    resto=ndimage.gaussian_filter(resto,0.5)
    alfa=np.clip(np.maximum(aro,resto),0,1)
    luz=np.where(resto>0.3, np.clip(V/200,0.6,1.1), 1.0)
    borde=np.clip(np.abs(fuera-dentro+0.5)/3.0,0,1)
    luz=luz*(1-0.55*np.clip((borde-0.45)/0.55,0,1))  # el canto, más oscuro: se distingue de la piel clara
    oro=np.array([238,176,64.])
    col=np.dstack([oro[k]*luz+ (255-oro[k])*np.clip(luz-0.85,0,1)*2 for k in range(3)])
    # reflejo suave en el cristal
    yy=np.arange(V.shape[0])[:,None]*np.ones(V.shape)
    reflejo=lente*0.10
    col=np.where((alfa>0)[...,None],col,np.full_like(col,255))
    alfa=np.maximum(alfa,reflejo)
    guardar(warp(np.dstack([np.clip(col,0,255),alfa*255]),'g2'),'accesorio-gafas-finas.png')
def gorra_pelo():
    # Máscara para el pelo bajo la gorra: se esconde todo lo que queda por encima del borde de abajo de la gorra
    a=np.asarray(Image.open(f'{OUT}/accesorio-gorra.png'))[...,3]/255.
    m=a>0.5; mask=np.ones(a.shape)
    for x in range(N):
        ys=np.where(m[:230,x])[0]
        if len(ys): mask[:ys.max()-3,x]=0
    mask=ndimage.gaussian_filter(mask,1.2)
    Image.fromarray(np.dstack([np.full((N,N,3),255,np.uint8),(mask*255).astype(np.uint8)]),'RGBA').save(f'{OUT}/accesorio-gorra-pelo.png')
def comprimir():
    import glob
    for f in glob.glob(f'{OUT}/accesorio-*.png'):
        a=np.array(Image.open(f).convert('RGBA')); a[a[...,3]==0,:3]=0
        Image.fromarray(a,'RGBA').save(f,optimize=True)
sol(); finas3(); pasta(); pendiente2(); gorra_pelo(); comprimir()
