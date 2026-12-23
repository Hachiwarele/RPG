"""Rasterize the game's original skies and terrain textures."""
from math import cos, hypot, sin
from pathlib import Path
from random import Random
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / 'public' / 'assets'
W, H = 384, 288
SCENES = {
    'title': ('#101827','#2b3c46','#56605c','#28383b','#18272b','#101d21'),
    'meadow': ('#203641','#586b62','#708470','#445f57','#294740','#1c3332'),
    'water': ('#142a3c','#334c5a','#617178','#2b4b59','#1c3847','#122937'),
    'forest': ('#1c3029','#415443','#61735b','#344e42','#223e34','#152a26'),
    'coast': ('#172636','#385160','#72818b','#354858','#203847','#142736'),
    'desert': ('#352b33','#7b5d5a','#b88d71','#785649','#5d453f','#3f3435'),
    'snow': ('#202e44','#526a80','#9aa9b5','#566e86','#405772','#293b55'),
    'ruins': ('#201c31','#4d4356','#75647a','#40374b','#2a273a','#1b202e'),
    'citadel': ('#281c2b','#634452','#a36a61','#623e48','#442a38','#281d2c'),
}
def rgb(hexstr):
    return tuple(int(hexstr[i:i+2],16) for i in (1,3,5))
def mix(a,b,t):
    return tuple(round(x+(y-x)*t) for x,y in zip(rgb(a),rgb(b)))

def landscape(name,p):
    rand=Random(71)
    a,b,c,middle,near,black=p
    title=name=='title'
    im=Image.new('RGB',(W,H))
    d=ImageDraw.Draw(im)
    for y in range(180):
        t=(y//3)*3/180
        d.line((0,y,W,y),fill=mix(a,b,min(t,1)))
    for _ in range(125 if title else 37):
        x,y=rand.randrange(W),rand.randrange(155)
        color=rand.choice(('#e6c988','#9c976f','#727e77','#526065')) if title else mix(a,c,.55)
        d.point((x,y),fill=color)
        if title and y%23==0:
            d.line((x-1,y,x+1,y),fill=color)
            d.point((x,y-1),fill=color)
    if title:
        d.ellipse((296,64,332,100),fill='#c0a674')
        d.ellipse((305,60,337,91),fill='#2a3c46')
    for level, (shade,base,amp) in enumerate(((c,168,25),(middle,190,46),(near,211,40))):
        points=[]
        for x in range(W):
            y=base+int(amp*(.55*sin(x/(53-level*8)+level)+.22*sin(x/19+level*2)+.16*sin(x/8)))
            points.append((x,y))
        d.polygon(points+[(W,H),(0,H)],fill=shade)
        for x in range(0,W,3):
            y=points[x][1]
            if x%9<6:
                d.line((x,y,x+2,y+rand.randrange(1,5)),fill=mix(shade,b,.46))
    if title:
        for x in range(0,W,4):
            r=rand.randrange(7,21)
            y=int(219+10*sin(x/29))
            if x>270 or x<121:
                d.polygon([(x,y-r),(x-r//4,y),(x+r//4,y)],fill='#17282b')
        for x,y,h in [(212,185,13),(226,185,23),(240,190,11),(254,190,15),(261,193,9),(198,185,6)]:
            d.rectangle((x,y-h,x+8,y+1),fill='#182529')
            d.polygon([(x-2,y-h),(x+4,y-h-6),(x+10,y-h)],fill='#2b3435')
            d.line((x+4,y-h+3,x+4,y-h+5),fill='#d4a161')
        d.polygon([(0,251),(37,237),(78,240),(120,254),(172,249),(214,235),(279,243),(349,223),(W,230),(W,H),(0,H)],fill=black)
        d.polygon([(0,256),(55,244),(91,245),(115,254),(96,261),(51,261),(0,275)],fill='#252e2c')
        d.polygon([(0,281),(38,267),(80,266),(93,271),(68,H),(0,H)],fill='#373832')
        for x,y,wide in [(26,232,13),(357,224,16),(373,222,12),(340,232,9)]:
            d.rectangle((x-1,y-55,x+1,y+4),fill='#172529')
            for i in range(5):
                yy=y-52+i*8
                ww=wide*(i+2)//6
                d.polygon([(x,yy-10),(x-ww,yy+9),(x+ww,yy+9)],fill=black)
                d.line((x-ww+2,yy+7,x,yy-7),fill='#30423b')
        for _ in range(650):
            x,y=rand.randrange(W),rand.randrange(220,H)
            if im.getpixel((x,y)) in (rgb(black),rgb('#373832'),rgb('#252e2c')):
                d.line((x,y,x+rand.randrange(4),y),fill=rand.choice(('#33423a','#52513d','#283832','#475045')))
        for x,y in [(185,218),(202,199),(156,241),(285,215),(317,171),(62,153),(127,211),(301,251),(176,266)]:
            d.point((x,y),fill='#f6c075')
            d.point((x-1,y+1),fill='#9c644a')
    else:
        for _ in range(500):
            x,y=rand.randrange(W),rand.randrange(193,H)
            d.line((x,y,x+rand.randrange(1,8),y),fill=rand.choice([black,near,mix(near,middle,.55)]))
        for y in range(229,H):
            dx=15+int((y-229)*2.7)
            for x in range(192-dx,192+dx):
                if (x*157+y*89)%19<4:
                    d.point((x,y),fill=mix(near,c,.44))
    im.save(OUT/f'{name}.png',optimize=True)

for key,colors in SCENES.items():
    landscape(key,colors)

im=Image.new('RGB',(64,64),'#141d27')
d=ImageDraw.Draw(im)
d.rectangle((4,4,59,59),outline='#9a7950',width=2)
d.rectangle((8,8,55,55),outline='#51463c')
d.polygon([(32,10),(44,31),(40,43),(33,49),(22,44),(19,35),(25,28),(26,18),(30,24)],fill='#b85d3c')
d.polygon([(32,19),(39,32),(37,41),(31,46),(25,40),(25,34)],fill='#eea369')
d.polygon([(32,29),(35,37),(32,42),(28,40)],fill='#ffdead')
for size in (192,512):
    im.resize((size,size),Image.Resampling.NEAREST).save(OUT/f'icon-{size}.png',optimize=True)
