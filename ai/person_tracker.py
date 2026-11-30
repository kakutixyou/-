# ============================================================
# python/ai/person_tracker.py
#
# YOLOv8で動画内の人物をトラッキング解析し結果をJSONで出力
# 使い方:
#   1. そのまま実行（ファイル選択ダイアログが開く）: python python/ai/person_tracker.py
#   2. パスを指定: python python/ai/person_tracker.py --input video.mp4
# ============================================================
import argparse
import json
import os
import sys
from pathlib import Path

# --- GUI用に追加 ---
import tkinter as tk
from tkinter import filedialog

def select_file_via_gui():
    """ファイル選択ダイアログを表示してパスを返す"""
    root = tk.Tk()
    root.withdraw()  # メインウィンドウを隠す
    root.attributes('-topmost', True)  # ダイアログを最前面に出す
    
    file_path = filedialog.askopenfilename(
        title="解析したい動画を選択してください",
        filetypes=[
            ("動画ファイル", "*.mp4 *.mov *.avi *.mkv *.webm *.mts"),
            ("すべてのファイル", "*.*")
        ]
    )
    root.destroy()
    return file_path
# ------------------

# def find_video(project_id: str) -> str:
def find_video(project_id: str) -> str | None:
    root      = Path(__file__).parent.parent.parent
    video_dir = root / 'projects' / project_id / 'assets' / 'videos'
    if not video_dir.exists():
        return None
    exts      = {'.mp4', '.mov', '.avi', '.mkv', '.webm', '.mts'}
    for f in sorted(video_dir.iterdir()):
        if f.suffix.lower() in exts and '_proxy_' not in f.stem:
            return str(f)
    return None


def track_persons(video_path: str, output_path: str,
                  interval_sec: float = 0.5,
                  conf_threshold: float = 0.4,
                  model_size: str = 'n') -> dict:
    try:
        from ultralytics import YOLO
        import cv2
    except ImportError:
        print('[ERROR] 依存ライブラリが不足しています:')
        print('  pip install ultralytics opencv-python-headless')
        sys.exit(1)

    print(f'[person_tracker] モデルロード: yolov8{model_size}.pt')
    model = YOLO(f'yolov8{model_size}.pt')

    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise RuntimeError(f'動画を開けません: {video_path}')

    fps           = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total_frames  = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    width         = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height        = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    step          = max(1, int(fps * interval_sec))

    print(f'[person_tracker] {width}x{height} @ {fps:.1f}fps / {total_frames}フレーム')
    print(f'[person_tracker] {interval_sec}秒ごとに解析 ({step}フレームごと)')

    frames_result = []
    frame_idx     = 0

    while True:
        ret, frame = cap.read()
        if not ret:
            break
        if frame_idx % step == 0:
            sec     = frame_idx / fps
            results = model.track(frame, persist=True, classes=[0], conf=conf_threshold, verbose=False)
            persons = []
            if results and results[0].boxes is not None:
                for box in results[0].boxes:
                    x1, y1, x2, y2 = box.xyxy[0].tolist()
                    track_id = int(box.id[0]) if box.id is not None else 0
                    persons.append({
                        'id':     track_id,
                        'bbox':   [round(x1/width,4), round(y1/height,4),
                                   round(x2/width,4), round(y2/height,4)],
                        'conf':   round(float(box.conf[0]), 3),
                        'center': [round((x1+x2)/2/width,4), round((y1+y2)/2/height,4)],
                    })
            frames_result.append({'frame': frame_idx, 'sec': round(sec,3), 'persons': persons})
            if frame_idx % (step * 20) == 0:
                print(f'  {frame_idx/total_frames*100:.1f}% ({frame_idx}/{total_frames})')
        frame_idx += 1

    cap.release()

    if not frames_result:
        return {}

    max_persons   = max((len(f['persons']) for f in frames_result), default=0)
    active_ranges = []
    in_range      = False
    range_start   = 0.0
    for f in frames_result:
        if f['persons'] and not in_range:
            in_range = True; range_start = f['sec']
        elif not f['persons'] and in_range:
            in_range = False
            active_ranges.append({'start': range_start, 'end': f['sec']})
    if in_range:
        active_ranges.append({'start': range_start, 'end': frames_result[-1]['sec']})

    result = {
        'video': video_path, 'fps': round(fps,3),
        'width': width, 'height': height,
        'total_frames': total_frames, 'interval_sec': interval_sec,
        'frames': frames_result,
        'summary': {
            'max_persons': max_persons,
            'analyzed_frames': len(frames_result),
            'active_ranges': active_ranges,
        },
    }
    os.makedirs(Path(output_path).parent, exist_ok=True)
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    return result


def main():
    parser = argparse.ArgumentParser(description='人物トラッキング解析')
    # required=Trueを外して、引数なしでも起動できるようにする
    parser.add_argument('--input',   help='入力動画ファイルパス')
    parser.add_argument('--project', help='プロジェクトID')
    parser.add_argument('--output',   default=None)
    parser.add_argument('--interval', type=float, default=0.5)
    parser.add_argument('--conf',     type=float, default=0.4)
    parser.add_argument('--model',    default='n', choices=['n','s','m','l','x'])
    args = parser.parse_args()

    # --- パス決定ロジックの改造 ---
    video_path = None
    if args.input:
        video_path = args.input
    elif args.project:
        video_path = find_video(args.project)
    
    # 引数が何もない場合はGUIを開く
    if not video_path or not os.path.exists(video_path):
        print('[info] ファイルが指定されていないため、選択ダイアログを開きます...')
        video_path = select_file_via_gui()
    
    if not video_path:
        print('[cancel] ファイルが選択されませんでした。処理を中断します。')
        return
    # ----------------------------

    output_path = args.output or str(Path(video_path).parent / f'{Path(video_path).stem}_tracking.json')
    print(f'[person_tracker] 解析開始: {video_path}')

    result = track_persons(video_path, output_path, args.interval, args.conf, args.model)
    if not result:
        print('[error] 解析結果が空です。')
        return

    s = result['summary']
    print(f'\n[完了] {output_path}')
    print(f'  解析フレーム: {s["analyzed_frames"]}枚 / 最大人数: {s["max_persons"]}人')
    for r in s['active_ranges']:
        print(f'  {r["start"]:.1f}s ~ {r["end"]:.1f}s')


if __name__ == '__main__':
    main()