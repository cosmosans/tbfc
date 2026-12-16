"""December 10: preserve each original edit while directing synced angle views."""
import copy,hashlib,json,math,subprocess,uuid,concurrent.futures
from fractions import Fraction as F
from pathlib import Path
from urllib.parse import urlparse,unquote
import xml.etree.ElementTree as E
import cv2,numpy as np
BASE=Path(__file__).resolve().parents[1];OUT=BASE/'output/alns-dec10';OUT.mkdir(exist_ok=True)
SOURCE=Path('/Users/cosmopro/Desktop/All Luck No Skill December 10.fcpxmld/Info.fcpxml');data=SOURCE.read_bytes();sha=hashlib.sha256(data).hexdigest();root=E.fromstring(data)
res={e.get('id'):e for e in root.find('resources')};project=root.find('./library/event/project');seq=project.find('sequence');spine=seq.find('spine');original=list(spine)
def t(e,k):return F(e.get(k,'0s')[:-1])
def ts(v):return str(v.numerator)+'/'+str(v.denominator)+'s'
assert all(c.tag=='mc-clip' and c.get('ref')=='r2' and all(x.tag=='mc-source' for x in c) for c in original)
angles=res['r2'].findall('./multicam/mc-angle');assert len(angles)==2
masks=[[[55,188],[350,191],[630,218],[638,317],[254,273]],[[40,183],[375,190],[430,202],[557,266],[262,246]]]
settings=json.loads((BASE/'config/director.json').read_text())
config={'sourceSHA256':sha,'pitchMasks':masks,'settings':settings,'method':'pitch-motion fallback; no ball detection'};(OUT/'config.json').write_text(json.dumps(config,indent=2));(OUT/'source.fcpxml').write_bytes(data)
cachekey=hashlib.sha256(json.dumps(config,sort_keys=True).encode()).hexdigest()

def analyze(ai):
 cache=OUT/f'camera-{ai}.json'
 if cache.exists():
  saved=json.loads(cache.read_text())
  if saved['key']==cachekey:return saved['scores']
 a=angles[ai];ref=a.find('ref-clip');compound=res[ref.get('ref')].find('sequence');all_scores=[]
 mask=np.zeros((360,640),np.uint8);cv2.fillPoly(mask,[np.array(masks[ai])],255)
 for ci,clip in enumerate(original):
  start=t(clip,'start');duration=t(clip,'duration');n=math.ceil(duration*2);scores=np.zeros(n);covered=np.zeros(n,bool);previous=None
  assert start>=t(ref,'offset') and start+duration<=t(ref,'offset')+t(ref,'duration')
  for c in compound.find('spine'):
   assert c.tag=='asset-clip' and c.find('timeMap') is None
   asset=res[c.get('ref')];path=Path(unquote(urlparse(asset.find('media-rep').get('src')).path));assert path.is_file()
   assert c.find('conform-rate').get('srcFrameRate')=='59.94'
   origin=t(ref,'offset')-t(ref,'start')+t(c,'offset');lo=max(0,math.ceil((origin-start)*2));hi=min(n,math.ceil((origin+t(c,'duration')-start)*2))
   if hi<=lo:continue
   seek=(start+F(lo,2)-origin)*F(1001,1000)+t(c,'start')-t(asset,'start');assert seek>=0
   cmd=['ffmpeg','-v','error','-hwaccel','videotoolbox','-ss',str(float(seek)),'-i',str(path),'-an','-vf','setpts=PTS/1.001,tpad=stop_mode=clone:stop_duration=1,fps=2,scale=640:360,format=gray','-frames:v',str(hi-lo),'-f','rawvideo','pipe:1']
   proc=subprocess.Popen(cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
   try:
    for i in range(lo,hi):
     b=proc.stdout.read(640*360)
     if len(b)!=640*360:raise RuntimeError(f'Short decode {path} {i}: '+proc.stderr.read().decode())
     gray=cv2.GaussianBlur(np.frombuffer(b,np.uint8).reshape(360,640),(5,5),0)
     if previous is not None:
      moving=((cv2.absdiff(gray,previous)>20)&(mask>0)).astype(np.uint8);_,_,stats,_=cv2.connectedComponentsWithStats(moving)
      scores[i]=sum(float(s[4]) for s in stats[1:] if 6<=s[4]<=500)/np.count_nonzero(mask)
     covered[i]=True;previous=gray
    proc.stdout.close();err=proc.stderr.read();assert proc.wait()==0,err
   finally:
    if proc.poll() is None:proc.kill();proc.wait()
   print(f"{a.get('name')}: timeline {float(t(clip,'offset'))+hi/2:.1f}s processed",flush=True)
  assert covered.all();all_scores.append(scores.tolist())
 cache.write_text(json.dumps({'key':cachekey,'scores':all_scores}));return all_scores

def main():
 with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
  futures=[pool.submit(analyze,i) for i in range(2)];scores=[f.result() for f in futures]
 smooth=[]
 for ci in range(len(original)):
  x=np.array([scores[a][ci] for a in range(2)]);sm=np.zeros_like(x)
  for i in range(x.shape[1]):sm[:,i]=np.mean(x[:,max(0,i-5):i+1],axis=1)
  smooth.append(sm)
 baseline=np.maximum(np.percentile(np.concatenate(smooth,axis=1),75,axis=1),.001)
 resources_before=E.tostring(root.find('resources'));segments=[];uncertain=[];active=0
 for ci,clip in enumerate(original):
  x=np.array([scores[a][ci] for a in range(2)]);s=smooth[ci]/baseline[:,None];n=x.shape[1];frames=int(t(clip,'duration')*60);cuts=[(0,active,'original_edit_boundary')];pending=None;since=0
  for i in range(n):
   total=float(s[:,i].sum());adv=float((s[1,i]-s[0,i])/max(total,.001));confidence=abs(adv)*min(1,total/2)
   candidate=1 if adv>settings['switchMargin'] else 0 if adv< -settings['switchMargin'] else active
   if confidence<settings['minimumEvidence']:uncertain.append(float(t(clip,'offset'))+i/2)
   if confidence<settings['minimumEvidence'] or candidate==active or int((x[:,i]/baseline)[1]>(x[:,i]/baseline)[0])!=candidate:pending=None;continue
   if pending!=candidate:pending=candidate;since=i
   if (i-since)/2>=settings['sustainedTransitionSeconds'] and (i*30-cuts[-1][0])/60>=settings['minimumShotSeconds']:
    active=candidate;cuts.append((i*30,active,'sustained_pitch_motion'));pending=None
  if len(cuts)>1 and frames-cuts[-1][0]<180:cuts.pop()
  active=cuts[-1][1]
  for k,(f,a,reason) in enumerate(cuts):
   end=cuts[k+1][0] if k+1<len(cuts) else frames
   part=copy.deepcopy(clip);part.set('offset',ts(t(clip,'offset')+F(f,60)));part.set('start',ts(t(clip,'start')+F(f,60)));part.set('duration',ts(F(end-f,60)))
   for c in list(part):part.remove(c)
   for ai,angle in enumerate(angles):E.SubElement(part,'mc-source',angleID=angle.get('angleID'),srcEnable='all' if ai==a else 'audio')
   segments.append({'startFrame':int(t(clip,'offset')*60)+f,'endFrame':int(t(clip,'offset')*60)+end,'videoAngle':angles[a].get('name'),'reason':reason,'originalClipIndex':ci,'sourceStart':part.get('start')});spine.append(part)
 for c in original:spine.remove(c)
 assert E.tostring(root.find('resources'))==resources_before
 assert sum(t(c,'duration') for c in spine)==t(seq,'duration')
 project.set('name','TBFC - All Luck No Skill Dec 10 - AutoDirector');project.set('uid',str(uuid.uuid4()).upper());project.attrib.pop('modDate',None)
 bundle=OUT/'All-Luck-No-Skill-Dec10-AutoDirector.fcpxmld';bundle.mkdir(exist_ok=True);E.indent(root);(bundle/'Info.fcpxml').write_bytes(b'<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE fcpxml>\n'+E.tostring(root,encoding='utf-8'))
 (OUT/'decisions.json').write_text(json.dumps({'schemaVersion':1,'fps':60,'timelineTimebase':'frames','segments':segments},indent=2))
 report={'durationSeconds':float(t(seq,'duration')),'cameraChanges':sum(a['videoAngle']!=b['videoAngle'] for a,b in zip(segments,segments[1:])),'segments':len(segments),'screenTimeSeconds':{a.get('name'):sum(s['endFrame']-s['startFrame'] for s in segments if s['videoAngle']==a.get('name'))/60 for a in angles},'audio':'Both source angles enabled throughout','preservedOriginalEditFrames':[int(t(c,'offset')*60) for c in original],'uncertainSeconds':uncertain,'method':'Motion fallback, not ball tracking','sourceSHA256':sha}
 (OUT/'diagnostics.json').write_text(json.dumps(report,indent=2));assert SOURCE.read_bytes()==data;print(json.dumps({k:v for k,v in report.items() if k!='uncertainSeconds'},indent=2))
if __name__=='__main__':main()
