from pathlib import Path
import subprocess, math
D=Path('/Users/cosmopro/Sites/tbfc/tbfc-arcade/src/art/challenges/frames');D.mkdir(exist_ok=True)
outer=[(24,8),(104,8),(114,82),(64,120),(14,82)]
angles=[]
for i,p in enumerate(outer):
 a=outer[i-1];b=outer[(i+1)%5];u=(a[0]-p[0],a[1]-p[1]);v=(b[0]-p[0],b[1]-p[1]);angles.append(round(math.degrees(math.acos(sum(x*y for x,y in zip(u,v))/(math.hypot(*u)*math.hypot(*v)))),2))
print(angles)
def run(args):subprocess.run(['/opt/homebrew/bin/magick']+args,check=True)
run(['-size','128x128','xc:none','+antialias','-fill','#100e0b','-draw','polygon 24,8 104,8 114,82 64,120 14,82','-fill','#ff7900','-draw','polygon 26,10 102,10 112,81 64,117 16,81','-fill','#100e0b','-draw','polygon 30,15 98,15 107,79 64,111 21,79','-fill','#fff0d1','-draw','rectangle 28,11 33,12 rectangle 27,13 29,15 rectangle 95,11 100,12 rectangle 99,13 101,15','/tmp/five-frame/base.png'])
run(['-size','128x128','xc:black','+antialias','-fill','white','-draw','polygon 32,17 96,17 105,78 64,108 23,78','/tmp/five-frame/window.png'])
run(['/tmp/five-frame/window.png','-alpha','off','-negate','/tmp/five-frame/inv.png'])
run(['/tmp/five-frame/base.png','/tmp/five-frame/inv.png','-compose','CopyOpacity','-composite','/tmp/five-frame/frame.png'])
# Retain transparency outside silhouette, and punch out scene window.
run(['/tmp/five-frame/base.png','-alpha','extract','/tmp/five-frame/inv.png','-compose','Multiply','-composite','/tmp/five-frame/alpha.png'])
run(['/tmp/five-frame/base.png','/tmp/five-frame/alpha.png','-alpha','off','-compose','CopyOpacity','-composite','+antialias','-fill','#100e0b','-draw','polygon 64,100 75,107 75,117 64,124 53,117 53,107','-fill','#ff7900','-draw','polygon 64,102 73,108 73,116 64,122 55,116 55,108','-fill','#181818','-draw','polygon 64,104 71,109 71,115 64,120 57,115 57,109','-fill','#fff0d1','-draw','rectangle 61,107 67,108 rectangle 61,109 62,111 rectangle 63,110 67,111 rectangle 66,112 67,114 rectangle 61,114 65,115','-filter','point','-resize','1254x1254!',str(D/'first-to-five-overlay.png')])
run(['/tmp/five-frame/window.png','-filter','point','-resize','1254x1254!',str(D/'first-to-five-window.png')])
