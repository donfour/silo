"""Turn the periodic Embree volume into the runtime radiance and distance texture."""
import gzip
import sys
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter, distance_transform_edt

grid = np.fromfile(sys.argv[1], '<f4').reshape(72,216,216,7)
def smooth(src, sigma):
    return gaussian_filter(src, (sigma, sigma, sigma, 0), mode=('wrap','nearest','nearest','nearest'))

# Treat the core as periodic in height. Distances are measured in voxels.
solid = grid[...,6] < .134
dist = distance_transform_edt(~np.tile(solid, (3,1,1)))[72:144]
air = smooth(np.minimum(grid[...,:3], 1.4), 1.28)
# Keep the emitter cores sharp. Empty cells pick up light from the full sphere of hit radiances.
wall = grid[...,3:6]
rgb = np.where(solid[...,None], wall*.80+.20*air, air)
rgb = .75*rgb+.25*smooth(rgb, .57)
print('Occupied',solid.mean(),'radiance percentiles', np.percentile(rgb,[10,25,50,80,95,99,100]))
out = np.empty((*grid.shape[:3],4),np.uint8)
out[...,:3] = np.round(127*np.clip(rgb/8,0,1)**.25)*2
out[...,3] = np.round(np.clip(dist*12,0,255))
path=Path(__file__).resolve().parents[2]/'src'/'ultra'/'extreme'/'field.bin'
path.write_bytes(gzip.compress(out.tobytes(), compresslevel=7, mtime=0))
print(path, path.stat().st_size)
