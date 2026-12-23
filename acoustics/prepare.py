"""Run from the repo root with a directory containing the SOFA files listed in NOTICE.md."""
from pathlib import Path
import numpy as np
import h5py,sys
src=Path(sys.argv[1])
out=Path('acoustics')
def pack(name,v):
    assert np.max(abs(v))<1
    np.rint(v*32767).astype('<i2').tofile(out/(name+'.pcm'))
for name in ['D1','D2']:
    a=h5py.File(src/(name+'_48K_24bit_256tap_FIR_SOFA.sofa'))
    assert b'Apache' in a.attrs['License']
    p=np.deg2rad(a['SourcePosition'][:,:2])
    def xyz(az,el):
        return np.array([np.cos(el)*np.cos(az),np.cos(el)*np.sin(az),np.sin(el)])
    dirs=xyz(*p.T).T
    # Positive azimuth to the right in Soundroom, left in SOFA.
    ids=[np.argmax(dirs@xyz(*np.deg2rad([-az,el]))) for el in range(-90,91,15) for az in range(0,360,5)]
    v=a['Data.IR'][:][ids]
    pack(name,v*(.85/abs(v).max()))
for name,base in [('control','CR1_KU_ROTM_'),('stage','SBS_KU_ROTM_PA')]:
    stereo=[]
    for side in 'LR':
        a=h5py.File(src/('BRIR_'+base+side+'.sofa'))
        assert b'BY-SA' in a.attrs['License'] and a['Data.SamplingRate'][0]==48000
        stereo.append(a['Data.IR'][::5,:,0,:])
    v=np.concatenate(stereo,axis=1)
    scale=.87/abs(v).max()
    pack(name,v[:,:,:6144]*scale)
    pack(name+'-late',v[0,:,6144:48000]*scale)

# Use the actual pair when available. A central source receives half of each input.
for name, sources in [('suite',['CR7_KU_ROTM_L','CR7_KU_ROTM_R']),
                      ('grand',['LBS_KU_ROTM_PAL']), ('mono',['SBS_KU_ROTM_SBC'])]:
    channels=[]
    for source in sources:
        with h5py.File(src/('BRIR_'+source+'.sofa')) as a:
            assert b'BY-SA' in a.attrs['License'] and a['Data.SamplingRate'][0]==48000
            channels.append(a['Data.IR'][::5,:,0,:])
    left=channels[0]
    if name=='grand':
        channels.append(left[(-np.arange(72))%72,::-1,:])
    if name=='mono':
        channels.append(left)
    v=np.concatenate(channels,axis=1)
    scale=.87/abs(v).max()
    pack(name,v[:,:,:6144]*scale)
    pack(name+'-late',v[0,:,6144:]*scale)
