"""Audit the delivered video, not the unencoded proof. Run from the project root.
render.mjs checks the clock of every match while it films.
"""
import json, pathlib, subprocess, re
import numpy as np

root=pathlib.Path('dist/instagram/3.0.1')
proof=pathlib.Path('.work/film301')
repo='https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game'
FPS,N=60,3600
cut=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import('./design/trailer/cut.mjs').then(c=>console.log(JSON.stringify({shots:c.shots,hits:c.HITS,lights:c.BOOSTS.map((_,i)=>c.litAt(i)),song:c.SONG})))"]))
cuts=[s['from'] for s in cut['shots'][1:]]
names=[s['name'] for s in cut['shots']]
assert names.index('zone')==names.index('ctf')+1
end=cut['shots'][-1]['from']
def ff(*args):
    return subprocess.check_output(['ffmpeg','-hide_banner','-v','error','-y',*map(str,args)])

def audit(lang):
    path=root/('krinik-o-virus-'+lang+'.mp4')
    catalog=proof/lang
    catalog.mkdir(exist_ok=True,parents=True)
    data=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(path)]))
    video,sound=data['streams']
    assert [video['width'],video['height'],video['avg_frame_rate'],video['nb_frames'],video['codec_name'],sound['codec_name']]==[1080,1920,'60/1',str(N),'h264','aac']
    assert abs(float(video['duration'])-60)<.01 and abs(float(sound['duration'])-60)<.05
    assert 6700000<=int(video['bit_rate'])<=7300000
    print(lang,video['duration'],video['bit_rate'],sound['duration'],sound['bit_rate'],flush=True)
    times=subprocess.check_output(['ffprobe','-v','error','-select_streams','v','-show_entries','packet=pts_time','-of','csv=p=0',str(path)])
    t=np.sort(np.array([float(v) for v in times.splitlines()]))
    assert len(t)==N and np.abs(t-np.arange(N)/FPS).max()<.00001
    audio=np.frombuffer(ff('-i',path,'-vn','-f','f32le','-ac',1,'-ar',48000,'-'),dtype=np.float32)[:60*48000]
    power=np.sqrt((audio.reshape(-1,24000)**2).mean(axis=1))
    print(lang,'peak',round(float(np.max(abs(audio))),3),'quietest half second',round(float(power.min()),4),flush=True)
    assert np.min(power)>.0005
    # Compare every decoded frame, including the cuts.
    vf='scale=135:240,format=gray'
    stream=subprocess.Popen(['ffmpeg','-loglevel','error','-xerror','-i',str(path),'-vf',vf,'-pix_fmt','gray','-f','rawvideo','-'],stdout=subprocess.PIPE)
    prev=None
    deltas=[];luma=[]
    for i in range(N):
        b=stream.stdout.read(135*240)
        assert len(b)==135*240
        a=np.frombuffer(b,dtype=np.uint8).astype(np.int16)
        luma.append(float(a.mean()))
        deltas.append(float(np.abs(a-prev).mean()) if i else 0)
        prev=a
    assert stream.wait()==0 and min(luma)>4
    (catalog/'motion.json').write_text(json.dumps(dict(deltas=deltas,luma=luma,cuts=cuts)))
    spikes=sorted([i for i in range(1,N) if i not in cuts],key=lambda i:-deltas[i])[:12]
    print(lang,'luma',min(luma),max(luma),'exact repeat',[i for i,d in enumerate(deltas) if i and d==0],
          'largest interior motion',[(i,round(deltas[i],2)) for i in spikes],flush=True)
    # The last scene stands still in its links, so a picture may repeat only there.
    assert not [i for i,d in enumerate(deltas) if i and d==0 and i<end]
    # Decode the repository QR in every second of the last scene.
    trace=subprocess.run(['ffmpeg','-hide_banner','-loglevel','repeat+info','-i',str(path),'-vf',"select='gte(n,%d)*(not(mod(n,60))+eq(n,%d))',quirc"%(end+20,N-1),'-fps_mode','passthrough','-an','-f','null','-'],stderr=subprocess.PIPE,check=True)
    found=re.findall('payload: (https://[^\\s]+)',trace.stderr.decode(errors='replace'))
    print(lang,'QR',len(found),set(found),flush=True)
    assert len(found)>=6 and set(found)=={repo}
    seam='+'.join('between(n,'+str(i-6)+','+str(i+5)+')' for i in cuts)
    ff('-i',path,'-filter_complex',
       "[0:v]split=2[sample][cut];"
       "[sample]fps=4,scale=135:240,tile=16x15[overview];"
       "[cut]select='"+seam+"',scale=135:240,tile=6x2[seams]",
       '-map','[overview]','-fps_mode','passthrough','-q:v',3,catalog/'sample-%02d.jpg',
       '-map','[seams]','-fps_mode','passthrough','-q:v',3,catalog/'cut-%02d.jpg')
    assert len(list(catalog.glob('cut-*.jpg')))==len(cuts)
    return audio

ru=audit('ru')
en=audit('en')
assert np.array_equal(ru,en)
print('Both audio tracks identical')

# Find transients in the trimmed recording before the game sounds are added.
# Cross-correlate the decoded AAC around each edit to catch mux or filter lag.
song=cut['song']
rate=16000
samples=np.frombuffer(ff('-ss',song['start'],'-i',song['file'],'-t',60,'-ac',1,'-ar',rate,'-f','f32le','-'),np.float32)
windows=np.lib.stride_tricks.sliding_window_view(samples,1024)[::80]
spectrum=np.abs(np.fft.rfft(windows*np.hanning(1024)))[:,:450]
flux=np.maximum(0,np.diff(np.log1p(3*spectrum),axis=0))
def strength(a):
    a=a.sum(axis=1)
    return a/np.percentile(a,99)
energy=strength(flux)+.4*strength(flux[:,1:10])+.3*strength(flux[:,130:])
times=(np.arange(len(energy))*80+552)/rate
offsets=[]
for frame in sorted(set(cuts+list(cut['hits'].values())+cut['lights'])):
    event=frame/FPS
    j=np.flatnonzero(abs(times-event)<.045)
    peak=j[energy[j].argmax()]
    centre=round(event*rate)
    reference=samples[centre-4000:centre+4000]
    decoded=ru[::3][centre-4400:centre+4400]
    corr=np.correlate(decoded,reference,'valid')
    lag=int(corr.argmax())-400
    delta=times[peak]+lag/rate-event
    offsets.append(abs(delta))
    print('accent',frame,'energy',round(energy[peak],2),'mux samples',lag,'offset ms',round(1000*delta,1))
    assert energy[peak]>.4 and abs(delta)<=1/FPS
print('Checked',len(offsets),'cue positions, max error ms',round(1000*max(offsets),1))
