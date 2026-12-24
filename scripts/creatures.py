"""Render the six original Ver.1.2 monster sheets at their native pixel size."""
from math import sin, tau
from pathlib import Path

from PIL import Image, ImageDraw

BASE = Path(__file__).resolve().parents[1] / 'public' / 'assets' / 'sprites'
INK = '#292535'

def eyes(d, centers, white, pupil):
    for x, y in centers:
        d.rectangle((x-3,y-2,x+3,y+2),fill=white)
        d.rectangle((x+1,y-1,x+2,y+2),fill=pupil)

def acidfin(d, frame):
    tail=int(3*sin(frame*tau/12))
    d.polygon([(5,32+tail),(18,35),(29,43),(12,46),(4,51),(13,40)],fill=INK)
    d.polygon([(9,35+tail),(28,42),(13,45),(15,40)],fill='#5d8e71')
    d.polygon([(23,36),(31,31),(36,18),(44,33),(51,39),(60,39),(65,46),(59,53),
               (46,54),(29,48),(14,42)],fill=INK)
    d.polygon([(18,41),(38,39),(50,38),(60,40),(62,46),(56,51),(45,50),(32,47)],fill='#b8ac8c')
    d.polygon([(32,38),(36,22),(43,35),(40,37)],fill='#7eab77')
    d.line((17,41,43,43),fill='#dcceb0',width=2)
    for i in range(5):
        x=25+i*4
        d.line((x,41,x+2,46+(i%2)),fill='#4c5a54',width=2)
    eyes(d,[(54,43)],'#deed89','#3b4552')
    d.line((50,49,59,49),fill=INK,width=2)
    for i in range(3):
        y=31-((frame*2+i*7)%19)
        d.rectangle((31+i*5,y,32+i*5,y+2),fill='#9cc371')

def hungrybook(d, frame):
    bob=round(sin(frame*tau/12)*2); y=22+bob
    d.polygon([(5,y+5),(29,y),(37,y+4),(57,y),(66,y+12),(62,y+34),(41,y+41),(25,y+34),(8,y+32)],fill=INK)
    d.polygon([(7,y+7),(29,y+2),(36,y+7),(57,y+3),(63,y+12),(59,y+22),(41,y+29),(8,y+22)],fill='#9a5461')
    d.polygon([(8,y+10),(29,y+5),(36,y+10),(56,y+5),(60,y+11),(39,y+16),(8,y+18)],fill='#e4c79c')
    d.polygon([(13,y+21),(31,y+16),(40,y+19),(59,y+14),(55,y+30),(39,y+35),(25,y+30)],fill='#241f31')
    for x in range(18,57,7):
        d.polygon([(x,y+19),(x+4,y+19),(x+2,y+24)],fill='#f2e0b9')
    eyes(d,[(23,y+10),(46,y+10)],'#f1ba74',INK)
    d.rectangle((39,y+25,44,y+34),fill='#d76c74')
    d.line((12,y+28,29,y+32,40,y+38,58,y+31),fill='#bd7a75',width=2)

def wanderingledger(d, frame):
    y=8+round(sin(frame*tau/12)*2)
    d.polygon([(22,y+2),(48,y),(54,y+5),(52,y+18),(45,y+21),(48,y+32),(46,y+41),
               (57,y+48),(49,y+55),(37,y+57),(28,y+50),(25,y+39),(22,y+13),(17,y+7)],fill=INK)
    d.polygon([(23,y+5),(47,y+3),(49,y+9),(43,y+18),(46,y+30),(42,y+41),(51,y+50),
               (39,y+53),(31,y+49),(30,y+37),(25,y+17)],fill='#c8b991')
    d.line((24,y+7,44,y+7,47,y+4),fill='#f0dcab',width=2)
    d.line((29,y+16,31,y+30,32,y+38),fill='#a48570',width=2)
    for i in range(4):
        d.line((32,y+13+5*i,42,y+13+5*i),fill='#776a74',width=2)
    eyes(d,[(34,y+32),(42,y+31)],'#a1cfc1','#45566a')
    for i in range(3):
        x=16+i*18; yy=y+29+((frame+i*7)%15)
        d.polygon([(x,yy),(x+6,yy+2),(x+3,yy+8),(x,yy+5)],fill='#a4bac0')

def starmask(d, frame):
    y=12+round(sin(frame*tau/12)*2)
    d.polygon([(7,y+14),(21,y+9),(29,y+6),(35,y),(42,y+6),(51,y+9),(65,y+15),(55,y+26),
               (53,y+40),(45,y+51),(36,y+55),(25,y+51),(18,y+38),(15,y+27)],fill=INK)
    d.polygon([(11,y+16),(28,y+9),(35,y+4),(42,y+9),(60,y+17),(51,y+27),(49,y+40),
               (44,y+46),(37,y+52),(27,y+47),(22,y+36),(18,y+24)],fill='#72619d')
    d.polygon([(36,y+8),(40,y+16),(49,y+17),(42,y+24),(44,y+33),(37,y+29),(31,y+33),(31,y+24),(25,y+18),(33,y+16)],fill='#e2bd8d')
    eyes(d,[(26,y+30),(47,y+30)],'#dfd8ef','#594c80')
    d.polygon([(31,y+40),(43,y+40),(37,y+47)],fill=INK)
    for i in range(4):
        x=8+i*17; yy=y+5+((i*13+frame*2)%44)
        if x<14 or x>55:
            d.line((x-2,yy,x+2,yy),fill='#e5d5ad')
            d.line((x,yy-2,x,yy+2),fill='#e5d5ad')

def drownedbell(d, frame):
    sway=round(sin(frame*tau/12)*4)
    d.line((29,5,34,12,35+sway,22),fill='#8d868c',width=4)
    d.polygon([(29+sway,19),(40+sway,19),(50+sway,25),(55+sway,45),(63+sway,54),
               (58+sway,60),(17+sway,60),(10+sway,54),(18+sway,45),(22+sway,28)],fill=INK)
    d.polygon([(29+sway,22),(40+sway,21),(47+sway,28),(52+sway,46),(60+sway,53),(54+sway,56),
               (20+sway,56),(14+sway,53),(22+sway,44),(25+sway,29)],fill='#738f86')
    d.line((26+sway,26,24+sway,43,20+sway,50),fill='#c6ae83',width=2)
    d.line((16+sway,53,56+sway,53),fill='#bdad85',width=3)
    d.ellipse((20+sway,53,54+sway,61),fill='#374555')
    d.ellipse((33+sway,56,41+sway,64),fill='#c3a46d')
    eyes(d,[(33+sway,38),(45+sway,39)],'#d9edbe','#3e5361')
    for i in range(3):
        x=9+i*22; y=21+(frame+i*5)%30
        d.ellipse((x,y,x+3,y+3),outline='#a4bfb5')

def stonehorn(d, frame):
    bob=round(sin(frame*tau/12))
    d.polygon([(8,36),(13,25),(23,22),(34,26),(40,22+bob),(48,18+bob),(59,19+bob),
               (64,25+bob),(62,42),(56,49),(51,48),(52,60),(44,60),(43,49),(27,49),
               (25,60),(18,60),(18,48),(9,45)],fill=INK)
    d.polygon([(11,35),(15,27),(23,25),(33,29),(44,24),(51,28),(54,43),(46,47),(28,47),(15,43)],fill='#787b94')
    for x,y in [(17,31),(31,36),(39,28),(24,41)]:
        d.polygon([(x-5,y+1),(x,y-4),(x+5,y-1),(x+3,y+3),(x-4,y+4)],fill='#a4a3ac')
    for x in [19,45]:
        d.line((x,47,x,57),fill='#9d98a0',width=4)
    d.ellipse((44,15+bob,67,34+bob),fill='#d3b482',outline=INK,width=2)
    d.ellipse((50,19+bob,62,30+bob),fill='#6d627a',outline='#9e8471',width=2)
    d.polygon([(51,30),(57,28),(64,32),(63,40),(58,45),(52,44),(48,39)],fill='#aaa7ba')
    eyes(d,[(58,33)],'#fff1ac',INK)
    x=14+((frame*7)%35)
    d.line((x-2,21,x+2,21),fill='#e1ca90')
    d.line((x,19,x,23),fill='#e1ca90')

def main():
    for draw in (acidfin,hungrybook,wanderingledger,starmask,drownedbell,stonehorn):
        sheet=Image.new('RGBA',(72*12,72))
        for i in range(12):
            frame=Image.new('RGBA',(72,72))
            draw(ImageDraw.Draw(frame),i)
            sheet.paste(frame,(72*i,0))
        sheet.save(BASE/f'{draw.__name__}.png',optimize=True)

if __name__=='__main__':
    main()
