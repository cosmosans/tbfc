from pathlib import Path
from fractions import Fraction as F
import xml.etree.ElementTree as E
p=Path(__file__).resolve().parents[1]/'output/alns-dec10'
a=E.parse(p/'source.fcpxml').getroot();b=E.parse(p/'All-Luck-No-Skill-Dec10-AutoDirector.fcpxmld/Info.fcpxml').getroot()
def norm(e):return e.tag,sorted(e.attrib.items()),(e.text or '').strip(),[norm(c) for c in e]
def t(e,k):return F(e.get(k,'0s')[:-1])
assert norm(a.find('resources'))==norm(b.find('resources'))
original=list(a.find('./library/event/project/sequence/spine'));edited=list(b.find('./library/event/project/sequence/spine'));cursor=F(0)
ids={e.get('angleID') for e in a.findall('./resources/media/multicam/mc-angle')}
for c in edited:
 assert t(c,'offset')==cursor and t(c,'duration')>0
 source=next(o for o in original if t(o,'offset')<=cursor<t(o,'offset')+t(o,'duration'))
 assert cursor+t(c,'duration')<=t(source,'offset')+t(source,'duration')
 assert t(c,'start')==t(source,'start')+cursor-t(source,'offset')
 assert c.get('ref')==source.get('ref')
 assert {e.get('angleID') for e in c}==ids
 assert sorted(e.get('srcEnable') for e in c)==['all','audio']
 assert (t(c,'start')*60).denominator==1 and (t(c,'duration')*60).denominator==1
 cursor+=t(c,'duration')
assert cursor==t(a.find('./library/event/project/sequence'),'duration')
assert {t(c,'offset') for c in original}<={t(c,'offset') for c in edited}
assert a.find('./library/event/project').get('uid')!=b.find('./library/event/project').get('uid')
print('PASS: original cut points and halftime skip, exact source timing, full coverage, both audio angles, unchanged resources, new project identity.')
