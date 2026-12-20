"""Original 30 second stereo mix for the Deepwell camera route."""
import numpy as np
from scipy import signal
from scipy.io.wavfile import write
from pathlib import Path
here = Path('.local/demo')
here.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(48291)
fs = 48000
n = fs * 30
t = np.arange(n) / fs
tau = 2*np.pi
mix = np.zeros((2,n))
wet = np.zeros(n)
def ramp(t,a,b):
    q=np.clip((t-a)/(b-a),0,1)
    return q*q*(3-2*q)
def span(t,a,b,attack,release):
    return ramp(t,a,a+attack)*ramp(t,b,b-release)
def band(signal_in,low,high,order=2):
    filt = signal.butter(order,[low,high],btype='bandpass',fs=fs,output='sos')
    return signal.sosfilt(filt,signal_in)
def air(length,low,high):
    y=band(rng.standard_normal(length),low,high)
    return y/np.sqrt(np.mean(y*y))
def tone(freq,x=t,phase=0):
    return np.sin(tau*freq*x+phase)
def place(y,at=0,pan=0,send=.25):
    start=int(at*fs)
    size=min(len(y),n-start)
    s=slice(start,start+size)
    mix[0,s]+=y[:size]*np.sqrt(1-pan)
    mix[1,s]+=y[:size]*np.sqrt(1+pan)
    wet[s]+=y[:size]*send
def local(sec):return np.arange(int(sec*fs))/fs

# Ventilation noise and structural resonance. Crossfade the space at the door and pump gallery.
living=span(t,15.05,19.55,1.15,.73)
service=span(t,18.86,23.37,.62,.86)
vistas=1-living*.79-service*.42
open_air=span(t,-.5,5.4,.7,2.4)+span(t,8.5,12.5,2,2)+span(t,23.8,32,3.5,2)
for f,g in [(42,.046),(58.9,.008),(60,.009),(83.5,.012),(120,.011),(181,.0035),(239,.0025)]:
    pan=rng.uniform(-.45,.45)
    place(g*(.47+service+vistas*.53)*tone(f,t,.14*tone(.23,t,f)+f),pan=pan)
for ch in range(2):
    pan=(-1)**ch*.8
    flutter=.97+.07*tone(.33,t,ch)+.04*tone(1.13)
    place((air(n,56,220)*.008+air(n,240,800)*.0035+air(n,550,5300)*.00135)*flutter*vistas,pan=pan,send=.02)
    place((air(n,280,650)*.006+air(n,2100,8000)*.0027)*service*(1+.27*tone(6.41,t,ch)),pan=pan,send=.05)
    place(air(n,200,2100)*.0015*living,pan=pan,send=.02)
place(air(n,34,104)*.013*vistas,send=.12)
place(air(n,420,640)*.0024*vistas*(1+open_air*.8),pan=-.31)
place(service*(1+.27*tone(6.41))*(.042*tone(48.5)+.022*tone(97)+.009*tone(194)+.003*tone(388)),pan=.2)
# Compressed air hiss with panned release
x=local(3.1)
place(air(len(x),1800,7400)*.011*span(x,.01,2.22,.22,1.6)*(1+.08*tone(17,x)),19.77,pan=-.51,send=.48)

# Slow sustained tones, bowed overtones, a distant bell-like harmonic at transitions.
root=41.20344
def string(f,env,lvl):
    for j,pan in enumerate([-.75,.77]):
        swell=.89+.11*tone(.15,t,j+f)
        phase=rng.uniform(0,tau)+.28*tone(.26,t,j)+.042*tone(4.07,t,j)
        detuned=f*(1+(.0017 if j else -.0017))
        v=0
        for k,amp in [(1,1),(2,.34),(3,.13),(4,.075),(5,.034)]:
            v+=amp*tone(detuned*k,t,k*phase+j)
        place(v*env*swell*lvl,pan=pan,send=.45)
arc=span(t,-.7,31,2.8,2.6)
string(root*2,arc*(.6+.3*open_air-.31*living),.012)
string(root*3,arc*(.5+.47*open_air),.009)
string(root*4,arc*(.55+.38*open_air),.006)
string(root*6*2**(-1/6),span(t,1,14,5,4.4),.007)
string(root*2*2**(-5/12),span(t,5,14,3,2.5),.009)
string(root*2*2**(3/12),span(t,10.3,19.45,4.25,1.72),.010)
string(root*6*2**(-1/3),span(t,11.1,21.4,4,2.9),.005)
string(root*1.5,span(t,18.12,28,1.8,3.8),.013)
string(root*2*2**(-2/12),span(t,19,26.3,3.4,2),.008)
string(root*6*2**(-1/6),span(t,21.1,30.3,4.75,2.2),.007)
string(root*9,span(t,24.1,30.1,3.3,1.85),.004)
for start,f,pan,gain in [(.28,root*9,.4,.012),(2.25,root*8,-.28,.013),(10.84,root*6,-.17,.015),(13.3,root*9,.54,.006),(16.33,root*8,.18,.01),(23.11,root*6,.38,.012),(26.12,root*8,-.22,.014)]:
    x=local(9)
    v=sum(a*tone(f*k,x)*np.exp(-x*(.68+.07*k)) for a,k in [(1,1),(.32,2),(.23,2.99),(.18,3.97),(.09,5.5)])
    place(v*gain*ramp(x,0,.18),start,pan,send=.86)
# Air surges and bass resonances across the main cuts.
for cut,amp in [(.4,.8),(4,.3),(7.75,.32),(11,.36),(19.25,1),(22.75,.32),(26.25,.94)]:
    x=local(3.8)
    env = np.exp(-1.65*x)*ramp(x,0,.1)
    lo = tone(39,x,2.55*(1-np.exp(-22*x)))+.26*tone(78,x)
    place(amp*(lo*.094+air(len(x),54,195)*.024)*env,cut-.09,.06,send=.48)
    if cut>2: place(amp*air(len(x),140,1650)*.005*span(x,0,1.63,1.04,.58),cut-1.04,-.32,send=.7)
# Footfalls combine the heel, a resonant deck and the high-frequency scuff.
def step(at,side,gain,metal):
    x=local(.83)
    pitch=rng.uniform(52,65)
    onset=ramp(x,0,.008)
    heel=(tone(pitch,x,3.15*(1-np.exp(-103*x)))*.09+.043*air(len(x),80,210))*np.exp(-x*30)
    outsole=(.012*air(len(x),175,920)+.005*air(len(x),800,3600))*np.exp(-x*36)
    deck=(tone(135+side*5.2,x)*.011+tone(236,x)*.006+tone(364,x)*.004)*np.exp(-x*13)
    scuff=air(len(x),550,4900)*.005*span(x,.036,.17,.042,.085)
    v=onset*(heel+outsole+deck*metal)+scuff
    place(gain*rng.uniform(.85,1.12)*v,at,side*.12,send=.64)
for i,(at,duration,walked,gain) in enumerate([(4,3.75,8.67,1),(7.75,3.25,6,.94),(11,3.5,7.11,.75),(14.5,4.75,5.25,.61),(19.25,3.5,6.6,.96)]):
    u=np.linspace(0,1,5000)
    dist=walked*(1-(1-u)**1.41 if i==3 else u-.38*np.sin(tau*u)/tau)
    hits=np.arange(.5,walked-.06,.855 if i==0 else .748)
    for j,d in enumerate(hits):
        hit=at+np.interp(d,dist,u)*duration
        step(hit+rng.uniform(-.014,.014),(-1)**j,gain*(.60 if 16<hit<19.25 else 1),[1,.65,.22,.04,.68][i])
# Latch, track and deceleration of the apartment door.
for at,g in [(15.035,.48),(15.088,1),(15.55,.78),(15.613,.31)]:
    x=local(.75)
    body=tone(68,x,2.52*(1-np.exp(-100*x)))*.117*np.exp(-x*18)
    ping=(tone(471,x)*.028+tone(803,x)*.014+tone(1806,x)*.007)*np.exp(-x*24)
    strike=air(len(x),140,5200)*.041*np.exp(-x*84)+air(len(x),140,420)*.026*np.exp(-x*46)
    place(g*(strike+ping+body)*ramp(x,0,.003),at,-.23 if at>15.5 else 0,send=.7)
x=local(.8)
slide=(.047*air(len(x),88,315)+.011*air(len(x),440,3000)+.005*air(len(x),2200,6100))
place((slide+.015*tone(340,x,-tau*180*x*x))*span(x,0,.515,.066,.25),15.086,-.21,send=.42)

# Diffuse stereo stairwell impulse response, with distinct first reflections.
for ch in range(2):
    x=local(3.2)
    tail=(air(len(x),89,1820)*np.exp(-x*2.74)+air(len(x),1450,6100)*.38*np.exp(-x*6.2))*ramp(x,.029,.087)
    ir=tail*(.49/np.linalg.norm(tail))
    for delay,vol in [(.036,.19),(.054,.15),(.079,.13),(.139,.1),(.194,.072),(.293,.041)]:
        ir[int((delay+rng.uniform(-.008,.008))*fs)]+=vol
    mix[ch]+=signal.fftconvolve(wet,ir)[:n]
    mix[ch]=band(mix[ch],32,15300)
mix*=span(t,0,30,.57,1.45)
mix=np.tanh(mix*2.45)
mix*=.87/np.max(abs(mix))
write(here/'mix.wav',fs,mix.T.astype('float32'))
print('RMS',np.round(20*np.log10(np.mean(mix.reshape(2,30,fs)**2,axis=(0,2))**.5),2))
