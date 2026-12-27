# pps.py archivo: qué crf usó el maestro (el PPS lo guarda); la apertura debe salir con el mismo para poder unirse sin recomprimir
import subprocess,re,sys
def pps(d): return [x.hex() for x in re.split(b'\x00\x00\x00?\x01',d) if x and x[0]&31 in(7,8)][:2]
def lee(f): return pps(subprocess.run(['ffmpeg','-v','error','-i',f,'-c','copy','-bsf:v','h264_mp4toannexb','-t','0.05','-f','h264','-'],capture_output=True).stdout)
if len(sys.argv)>2: print('iguales' if lee(sys.argv[1])==lee(sys.argv[2]) else 'DISTINTOS'); sys.exit()
q=lee(sys.argv[1])[1]
for c in (16,18,17,15,14,19,20):
    d=subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','color=gray:s=1080x1920:r=30:d=0.1','-c:v','libx264','-crf',str(c),'-pix_fmt','yuvj420p','-f','h264','-'],capture_output=True).stdout
    if pps(d)[1]==q: print(c); break
else: print('?')
