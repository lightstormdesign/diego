import subprocess, sys, numpy as np
from PIL import Image, ImageFilter
a_png, b_mp4, out = sys.argv[1:4]
W, H = 1080, 1920
FADE = 24  # frames: full match at clip 2's first frame, its own look after 1s
def blur(x):  # low frequency only: exposure and vignette, not detail
    im = Image.fromarray(np.clip(x, 0, 255).astype('uint8')).resize((54, 96), Image.BILINEAR).filter(ImageFilter.GaussianBlur(4))
    return np.asarray(im.resize((W, H), Image.BICUBIC)).astype(np.float32)
A = np.asarray(Image.open(a_png).convert('RGB')).astype(np.float32)
dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', b_mp4, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-c:v', 'libx264', '-crf', '8', '-preset', 'fast', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
gain = None; n = 0
while True:
    buf = dec.stdout.read(W * H * 3)
    if len(buf) < W * H * 3: break
    f = np.frombuffer(buf, np.uint8).reshape(H, W, 3).astype(np.float32)
    if gain is None:
        gain = np.ones_like(f)
        for _ in range(4):  # refine: the match of the matched frame
            gain = np.clip(gain * (blur(A) + 4) / (blur(f * gain) + 4), 0.7, 3.5)
        # ...and its contrast: clip 1 ends softer (hazier) than clip 2 opens,
        # so clip 2's local contrast about its local mean is scaled to clip
        # 1's last frame (low frequency, like the gain)
        g0 = f * gain
        mu_a, mu_b = blur(A), blur(g0)
        sd_a = np.sqrt(blur((A - mu_a) ** 2) + 1)
        sd_b = np.sqrt(blur((g0 - mu_b) ** 2) + 1)
        con = np.clip(sd_a / sd_b, 0.5, 1.5)
    if n < FADE:
        w = 0.5 + 0.5 * np.cos(np.pi * n / FADE)  # 1 -> 0, eased
        f = f * (1 + (gain - 1) * w)
        mu = blur(f)
        f = mu + (f - mu) * (1 + (con - 1) * w)
    enc.stdin.write(np.clip(f, 0, 255).astype(np.uint8).tobytes()); n += 1
enc.stdin.close(); enc.wait(); print('frames', n, 'gain centre', gain[960, 540].round(2), 'edge', gain[960, 20].round(2), 'top', gain[30, 540].round(2), 'contrast centre', con[960, 540].round(2), 'mean', con.mean().round(2))
