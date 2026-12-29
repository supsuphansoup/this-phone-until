from PIL import Image
import sys,json,os
out,pub,ast=sys.argv[1:4]
sets=['row','square','rowoff','squareoff']
F={s:[Image.open(f'{out}/{s}_{i:02d}.png').convert('RGBA') for i in range(24)] for s in sets}
bb=[im.getbbox() for s in sets for im in F[s]]
box=(min(b[0] for b in bb),min(b[1] for b in bb),max(b[2] for b in bb),max(b[3] for b in bb))
w=600;k=w/(box[2]-box[0]);h=round((box[3]-box[1])*k)
m=json.load(open(out+'/matrix.json'));print('size',w,h,'matrix',[round(x*k,4) for x in m[:4]]+[round((m[4]-box[0])*k,2),round((m[5]-box[1])*k,2)])
for s in sets:
    fr=[i.crop(box).resize((w,h),Image.LANCZOS) for i in F[s]]
    fr[-1].save(f'{pub}/{s}.webp',quality=86,method=5)
    a=fr[::1]
    a[0].save(f'{pub}/{s}-turn.webp',save_all=True,append_images=a[1:],duration=[48]*(len(a)-1)+[60000],loop=1,quality=60,method=4)
    if s=='row': sh=Image.new('RGB',(w*4,h),'white'); [sh.paste(fr[j],(w*n,0),fr[j]) for n,j in enumerate([0,4,9,23])]; sh.save('row.png')
    if s=='squareoff': sh=Image.new('RGB',(w*3+500,h),'white'); [sh.paste(Image.open(f'{pub}/{q}.webp').convert('RGBA'),(w*n,0),Image.open(f'{pub}/{q}.webp').convert('RGBA')) for n,q in enumerate(['rowoff','square'])]; sh.paste(fr[23],(w*2,0),fr[23])
for c in ['row','square']:
    g=Image.open(f'{out}/og_{c}.png').convert('RGBA');g=g.crop(g.getbbox());g=g.resize((round(g.width*560/g.height),560),Image.LANCZOS);g.quantize(200,method=2).save(f'{ast}/phone-{c}.png');print('og',c,g.size)
    for n,t in enumerate(['ink','silver','sage','graphite','sand']):
        i=Image.open(f'{out}/t_{c}_{t}.png').convert('RGBA');i=i.crop(i.getbbox());i=i.resize((round(i.width*240/i.height),240),Image.LANCZOS);print(i.size,end=' ');i.save(f'{pub}/{c}-{t}.webp',quality=88)
        sh.paste(i,(w*3+(n%2)*220,(n//2)*230+(0 if c=='row' else 0)),i) if c=='square' else None
sh.save('mix.png')
