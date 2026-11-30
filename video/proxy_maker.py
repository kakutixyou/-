# ============================================================
# python/video/proxy_maker.py
#
# 元動画から低解像度・軽量なプロキシ動画を生成する
# 使い方:
#   python python/video/proxy_maker.py --input video.mp4
#   python python/video/proxy_maker.py --project my-first-project
# ============================================================
import argparse
import os
import sys
import subprocess
from pathlib import Path

PRESETS = {
    'quarter':   {'scale': '960:540',  'crf': 28, 'preset': 'ultrafast', 'suffix': '_proxy_540'},
    'half':      {'scale': '1280:720', 'crf': 23, 'preset': 'veryfast',  'suffix': '_proxy_720'},
    'thumbnail': {'scale': '426:240',  'crf': 35, 'preset': 'ultrafast', 'suffix': '_proxy_240'},
}


def find_ffmpeg() -> str:
    import shutil
    path = shutil.which('ffmpeg')
    if path:
        return path
    for c in [r'C:\ffmpeg\bin\ffmpeg.exe', r'C:\Program Files\ffmpeg\bin\ffmpeg.exe']:
        if os.path.exists(c):
            return c
    raise FileNotFoundError('ffmpegが見つかりません。PATHに追加するか --ffmpeg で指定してください')


def make_proxy(input_path: str, output_dir: str = None,
               preset_name: str = 'quarter', ffmpeg_path: str = 'ffmpeg',
               overwrite: bool = False) -> dict:
    preset      = PRESETS[preset_name]
    input_path  = str(Path(input_path).resolve())
    out_dir     = output_dir or str(Path(input_path).parent / 'proxy')
    os.makedirs(out_dir, exist_ok=True)

    output_path = str(Path(out_dir) / f'{Path(input_path).stem}{preset["suffix"]}.mp4')

    if os.path.exists(output_path) and not overwrite:
        print(f'  [スキップ] 既に存在: {output_path}')
        return {'input': input_path, 'output': output_path, 'skipped': True}

    cmd = [
        ffmpeg_path,
        '-i', input_path,
        '-vf', f'scale={preset["scale"]}',
        '-c:v', 'libx264',
        '-crf', str(preset['crf']),
        '-preset', preset['preset'],
        '-c:a', 'aac', '-b:a', '96k',
        '-movflags', '+faststart',
        '-y', output_path,
    ]

    print(f'  変換中: {Path(input_path).name} → {preset["scale"]}')
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f'FFmpegエラー:\n{result.stderr[-800:]}')

    return {
        'input':       input_path,
        'output':      output_path,
        'size_before': os.path.getsize(input_path),
        'size_after':  os.path.getsize(output_path),
        'skipped':     False,
    }


def main():
    parser = argparse.ArgumentParser(description='プロキシ動画生成ツール')
    group  = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--input',   help='入力動画ファイルパス')
    group.add_argument('--project', help='プロジェクトID（assets/videos一括）')
    parser.add_argument('--preset',    default='quarter', choices=PRESETS.keys())
    parser.add_argument('--output',    default=None)
    parser.add_argument('--ffmpeg',    default=None)
    parser.add_argument('--overwrite', action='store_true')
    args = parser.parse_args()

    try:
        ffmpeg = args.ffmpeg or find_ffmpeg()
    except FileNotFoundError as e:
        print(f'[ERROR] {e}', file=sys.stderr); sys.exit(1)

    print(f'[proxy_maker] ffmpeg: {ffmpeg}')
    print(f'[proxy_maker] プリセット: {args.preset} ({PRESETS[args.preset]["scale"]})')

    if args.input:
        if not os.path.exists(args.input):
            print(f'[ERROR] 見つかりません: {args.input}', file=sys.stderr); sys.exit(1)
        r = make_proxy(args.input, args.output, args.preset, ffmpeg, args.overwrite)
        if not r['skipped']:
            before = r['size_before'] / 1024 / 1024
            after  = r['size_after']  / 1024 / 1024
            print(f'[完了] {r["output"]}')
            print(f'  {before:.1f}MB → {after:.1f}MB ({after/before*100:.1f}%)')
    else:
        root      = Path(__file__).parent.parent.parent
        video_dir = root / 'projects' / args.project / 'assets' / 'videos'
        if not video_dir.exists():
            print(f'[ERROR] {video_dir}', file=sys.stderr); sys.exit(1)
        exts   = {'.mp4', '.mov', '.avi', '.mkv', '.webm', '.mts', '.m2ts'}
        videos = [f for f in video_dir.iterdir()
                  if f.suffix.lower() in exts and '_proxy_' not in f.stem]
        print(f'[proxy_maker] {len(videos)}本を処理')
        for v in videos:
            try:
                make_proxy(str(v), str(video_dir / 'proxy'), args.preset, ffmpeg, args.overwrite)
            except Exception as e:
                print(f'  [ERROR] {v.name}: {e}', file=sys.stderr)


if __name__ == '__main__':
    main()