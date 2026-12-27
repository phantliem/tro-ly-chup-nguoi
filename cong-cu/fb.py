#!/usr/bin/env python3
"""Lấy reel công khai của một trang Facebook (không đăng nhập) để học cách chụp, tạo dáng.

  python3 cong-cu/fb.py reels <địa chỉ mục reels của trang>      -> in mã các reel đang hiện (khoảng 10 clip mới nhất)
  python3 cong-cu/fb.py tai <mã reel hoặc địa chỉ reel> <thư mục> -> tải <mã>.mp4, ghép khung hình <mã>_a.jpg (toàn clip),
                                                                    <mã>_b*.jpg (dày hơn, cắt vùng phụ đề), in mô tả clip
Cần: node + playwright (Chromium), ffmpeg, curl. Video nằm ở máy chủ video-*.xx.fbcdn.net: máy chủ nào bị mạng chặn thì
script báo tên máy chủ, không tìm cách khác. Thư mục tải về để NGOÀI kho mã (không đẩy video, hình của kênh lên GitHub).
"""
import sys, re, json, os, subprocess, collections
D = os.path.dirname(os.path.abspath(__file__))
js = lambda x: json.loads('"' + x + '"')

def trang(url, f):
    r = subprocess.run(['node', os.path.join(D, 'fb_trang.js'), url, f], capture_output=True, text=True, timeout=200)
    return (r.stdout.split() or [''])[0], open(f, encoding='utf-8', errors='replace').read()

def reels(url, tam):
    den, h = trang(url, os.path.join(tam, 'trang.html'))
    if '/login' in den: print('BI DOI DANG NHAP:', den); return []
    return list(collections.Counter(re.findall(r'(?:\\?/reel\\?/|"video_id":"|\\?/videos\\?/)(\d{12,20})', h)))

def tai(ma, tm):
    os.makedirs(tm, exist_ok=True)
    url = ma if ma.startswith('http') else f'https://www.facebook.com/reel/{ma}/'
    den, s = trang(url, os.path.join(tm, 'reel.html'))
    m = re.search(r'/reel/(\d{12,20})', den); ma = m.group(1) if m else re.sub(r'\W', '', ma)[-16:]
    v = re.search(r'"browser_native_sd_url":"(https:[^"]+)"', s); t = re.findall(r'"message":\{"text":"([^"]{5,900})"', s)
    print('ma:', ma); print('mo ta:', js(t[0]) if t else '')
    if not v: print('KHONG CO VIDEO (trang doi dang nhap hoac clip bi go)'); return 1
    u = js(v.group(1)); f = os.path.join(tm, ma + '.mp4')
    r = subprocess.run(['curl', '-s', '-m', '240', '-o', f, '-w', '%{http_code}', u], capture_output=True, text=True)
    if r.stdout != '200': print('KHONG TAI DUOC video tu may chu', re.match(r'https://([^/]+)', u).group(1), '->', r.stdout); return 1
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout or 0)
    b = 4 if d > 70 else 3 if d > 36 else 2; hang = int(d / b / 6) + 1
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-vf', f'fps=1/{b},scale=250:-1,tile=6x{hang}', '-frames:v', '1', os.path.join(tm, ma + '_a.jpg')])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-vf', 'fps=1.5,crop=iw:ih*0.5:0:ih*0.08,scale=300:-1,tile=6x4', os.path.join(tm, ma + '_b%d.jpg')])
    print(f'dai {d:.0f}s ->', ma + '_a.jpg,', ma + '_b*.jpg trong', tm); return 0

if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == 'reels': import tempfile; print(' '.join(reels(sys.argv[2], tempfile.mkdtemp())))
    elif len(sys.argv) == 4 and sys.argv[1] == 'tai': sys.exit(tai(sys.argv[2], sys.argv[3]))
    else: print(__doc__)
