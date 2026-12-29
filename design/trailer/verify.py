"""Audit the delivered video, not the unencoded proof. Run from the project root.
[TESTED: 2026-12-29 · both encodes in testcases/reports/2026-12-29_210.md]
"""
import json, pathlib, subprocess, re
import numpy as np

root=pathlib.Path('dist/instagram/2.1.0')
proof=pathlib.Path('.work/promo210')
repo='https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game'
cuts=[round(np.ceil(90*n/7-1e-8)) for n in (10,18,26,34,42,50,58,66,78,86,96,108,120,126)]
def ff(*args):
    return subprocess.check_output(['ffmpeg','-hide_banner','-v','error','-y',*map(str,args)])

def audit(lang):
    path=root/('krinik-o-virus-'+lang+'.mp4')
    catalog=proof/lang
    catalog.mkdir(exist_ok=True,parents=True)
    data=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(path)]))
    video,sound=data['streams']
    assert [video['width'],video['height'],video['avg_frame_rate'],video['nb_frames'],video['codec_name'],sound['codec_name']]==[1080,1920,'30/1','1800','h264','aac']
    assert abs(float(video['duration'])-60)<.01 and abs(float(sound['duration'])-60)<.05
    assert 7850000<=int(video['bit_rate'])<=8150000
    print(lang,video['duration'],video['bit_rate'],sound['duration'],sound['bit_rate'],flush=True)
    times=subprocess.check_output(['ffprobe','-v','error','-select_streams','v','-show_entries','packet=pts_time','-of','csv=p=0',str(path)])
    t=np.sort(np.array([float(v) for v in times.splitlines()]))
    assert len(t)==1800 and np.abs(t-np.arange(1800)/30).max()<.00001
    audio=np.frombuffer(ff('-i',path,'-vn','-f','f32le','-ac',1,'-ar',48000,'-'),dtype=np.float32)[:60*48000]
    power=np.sqrt((audio.reshape(-1,24000)**2).mean(axis=1))
    print(lang,'peak',round(float(np.max(abs(audio))),3),'quietest half second',round(float(power.min()),4),flush=True)
    assert np.min(power)>.0005
    # Compare every decoded frame, including all 14 transitions.
    vf='scale=135:240,format=gray'
    stream=subprocess.Popen(['ffmpeg','-loglevel','error','-xerror','-i',str(path),'-vf',vf,'-pix_fmt','gray','-f','rawvideo','-'],stdout=subprocess.PIPE)
    prev=None
    deltas=[];luma=[]
    for i in range(1800):
        b=stream.stdout.read(135*240)
        assert len(b)==135*240
        a=np.frombuffer(b,dtype=np.uint8).astype(np.int16)
        luma.append(float(a.mean()))
        deltas.append(float(np.abs(a-prev).mean()) if i else 0)
        prev=a
    assert stream.wait()==0 and min(luma)>4
    (catalog/'motion.json').write_text(json.dumps(dict(deltas=deltas,luma=luma,cuts=cuts)))
    spikes=sorted([i for i in range(1,1800) if i not in cuts],key=lambda i:-deltas[i])[:12]
    print(lang,'luma',min(luma),max(luma),'exact repeat',[i for i,d in enumerate(deltas) if i and d==0],
          'largest interior motion',[(i,round(deltas[i],2)) for i in spikes],flush=True)
    # Decode the repository QR from the first and last frame and every second in between.
    trace=subprocess.run(['ffmpeg','-hide_banner','-loglevel','repeat+info','-i',str(path),'-vf',"select='gte(n,1620)*(not(mod(n,30))+eq(n,1799))',quirc",'-fps_mode','passthrough','-an','-f','null','-'],stderr=subprocess.PIPE,check=True)
    found=re.findall('payload: (https://[^\\s]+)',trace.stderr.decode(errors='replace'))
    print(lang,'QR',len(found),set(found),flush=True)
    assert found==[repo]*7
    seam='+'.join('between(n,'+str(i-6)+','+str(i+5)+')' for i in cuts)
    ff('-i',path,'-filter_complex',
       "[0:v]split=3[all][sample][cut];"
       "[all]scale=270:480,tile=4x3[tiles];"
       "[sample]fps=4,scale=135:240,tile=10x6[overview];"
       "[cut]select='"+seam+"',scale=135:240,tile=6x2[seams]",
       '-map','[tiles]','-fps_mode','passthrough','-q:v',3,catalog/'frames-%03d.jpg',
       '-map','[overview]','-fps_mode','passthrough','-q:v',3,catalog/'sample-%02d.jpg',
       '-map','[seams]','-fps_mode','passthrough','-q:v',3,catalog/'cut-%02d.jpg')
    assert len(list(catalog.glob('frames-*.jpg')))==150
    assert len(list(catalog.glob('cut-*.jpg')))==14
    return audio

ru=audit('ru')
en=audit('en')
assert np.array_equal(ru,en)
print('Both audio tracks identical')
