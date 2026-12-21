import ctypes as ct, os, sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

os.environ["OIDN_NUM_THREADS"] = "3"
lib = ct.CDLL("libOpenImageDenoise.so.2")
P = ct.c_void_p
S = ct.c_size_t
C = ct.c_char_p
I = ct.c_int


def fn(name, t, *args):
    f = getattr(lib, "oidn" + name)
    f.argtypes = list(args)
    f.restype = t
    return f


d = fn("NewDevice", P, I)(1)
fn("SetDeviceInt", None, P, C, I)(d, b"numThreads", 3)
fn("CommitDevice", None, P)(d)


def check():
    e = C()
    if fn("GetDeviceError", I, P, ct.POINTER(C))(d, ct.byref(e)):
        raise Exception(e.value)


check()
a = np.load("irr" + sys.argv[1] + ".npy")
n = len(a)


def denoise(src, name=b"RTLightmap"):
    dest = np.zeros_like(src)
    f = fn("NewFilter", P, P, C)(d, name)
    check()
    for lab, t in ((b"color", src), (b"output", dest)):
        fn("SetSharedFilterImage", None, P, C, P, I, S, S, S, S, S)(
            f, lab, t.ctypes.data, 3, n, n, 0, 0, 0
        )
    if name == b"RT":
        fn("SetFilterBool", None, P, C, ct.c_bool)(f, b"hdr", True)
    fn("CommitFilter", None, P)(f)
    check()
    fn("ExecuteFilter", None, P)(f)
    check()
    fn("ReleaseFilter", None, P)(f)
    return dest


try:
    b = denoise(a)
except Exception as e:
    print(e)
    b = denoise(a, b"RT")
np.save("clean" + sys.argv[1], b)
print(np.percentile(b, [0.05, 1, 15, 35, 50, 75, 98, 100]))
