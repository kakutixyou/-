# ============================================================
# python/video/exo_generator.py
#
# json → AviutlのEXO形式に変換
# 使い方:
#   引数なしで実行するとファイル選択ダイアログが開きます。
# ============================================================
import json
import argparse
import os
import sys
from pathlib import Path

# --- GUI用に追加 ---
import tkinter as tk
from tkinter import filedialog

def select_file_via_gui(title="読み込むJSONファイルを選択してください"):
    root = tk.Tk()
    root.withdraw()
    root.attributes('-topmost', True)
    file_path = filedialog.askopenfilename(
        title=title,
        filetypes=[("JSONファイル", "*.json"), ("すべてのファイル", "*.*")]
    )
    root.destroy()
    return file_path
# ------------------

def sec_to_frame(sec: float, fps: int) -> int:
    return int(round(sec * fps))

def escape_exo(text: str) -> str:
    return text.replace('\n', '\\n').replace('"', '\\"')

# ============================================================
# テロップ・チャプター変換 (既存のまま)
# ============================================================
def caption_to_exo(event: dict, idx: int, fps: int, width: int, height: int) -> str:
    start = sec_to_frame(event.get('at', 0), fps)
    end   = sec_to_frame(event.get('at', 0) + event.get('duration', 3.0), fps) - 1
    style = event.get('style', {})
    font_size = style.get('fontSize', 34)
    color_hex = style.get('color', '#ffffff').lstrip('#')
    try:
        r, g, b = int(color_hex[0:2], 16), int(color_hex[2:4], 16), int(color_hex[4:6], 16)
        color_bgr = b | (g << 8) | (r << 16)
    except ValueError:
        color_bgr = 16777215 # 白
    
    y_offset = int(height * 0.38) # デフォルト下部
    text = escape_exo(event.get('text', 'テキスト'))

    return '\n'.join([
        f'[{idx}]', f'start={start}', f'end={end}', f'layer=2', f'overlay=1', f'camera=0', '',
        f'[{idx}.0]', f'_name=テキスト', f'サイズ={font_size}', f'表示速度=0.0', f'文字毎に個別オブジェクト=0',
        f'移動座標上に表示する=0', f'自動スクロール=0', f'B=0', f'I=0', f'type=0', f'autoadjust=0',
        f'soft=0', f'monospace=0', f'align=4', f'spacing_x=0', f'spacing_y=0', f'precision=0',
        f'color={color_bgr}', f'color2=0', f'font=MS Gothic', f'text={text}', '',
        f'[{idx}.1]', f'_name=標準描画', f'X=0.0', f'Y={y_offset}.0', f'Z=0.0',
        f'拡大率=100.00', f'透明度=0.00', f'回転=0.00', f'blend=0',
    ])

def make_header(total_frames: int, fps: int, width: int, height: int) -> str:
    return '\n'.join([
        '[exedit]', f'width={width}', f'height={height}', f'rate={fps}',
        f'scale=1', f'length={max(100, total_frames)}', f'audio_rate=44100', f'audio_ch=2',
    ])

# ============================================================
# メイン変換
# ============================================================
def generate_exo(events_path: str, output_path: str, fps: int = 30, width: int = 1920, height: int = 1080) -> dict:
    with open(events_path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    # 読み込んだJSONが timeline-events.json か _tracking.json かを簡易判定
    events = data.get('events', [])
    is_tracking_data = 'frames' in data and 'video' in data

    sections = []
    obj_idx  = 0
    skipped  = []
    total_frames = 100

    if events:
        # timeline-events.json の場合の処理
        total_sec = max((e.get('at', 0) + e.get('duration', 0) for e in events), default=60.0) + 2.0
        total_frames = sec_to_frame(total_sec, fps)
        sections.append(make_header(total_frames, fps, width, height))

        for event in sorted(events, key=lambda e: e.get('at', 0)):
            kind = event.get('kind')
            if kind == 'caption':
                sections.append(caption_to_exo(event, obj_idx, fps, width, height))
                obj_idx += 1
            else:
                skipped.append(f"{kind}:{event.get('id','?')}")
    
    elif is_tracking_data:
        # 簡易トラッキングデータ変換（仮実装：最初の数フレームの座標をテキストとして配置）
        print("[info] トラッキングデータを検出しました。簡易変換を行います。")
        total_frames = data.get('total_frames', 300)
        sections.append(make_header(total_frames, fps, width, height))
        
        # 最初の人が見つかったフレームにマーカー（テキスト）を置くテスト
        for frame_data in data.get('frames', []):
            if frame_data.get('persons'):
                start_frame = sec_to_frame(frame_data['sec'], fps)
                # 仮のイベントデータを作ってcaption_to_exoに渡す
                dummy_event = {'at': frame_data['sec'], 'duration': 1.0, 'text': 'Person Detected!'}
                sections.append(caption_to_exo(dummy_event, obj_idx, fps, width, height))
                obj_idx += 1
                break # テストなので1個だけで終了

    exo_text = '\n\n'.join(sections) + '\n'

    with open(output_path, 'w', encoding='shift_jis', errors='replace') as f:
        f.write(exo_text)

    return {
        'output':       output_path,
        'objects':      obj_idx,
        'total_frames': total_frames,
        'skipped':      skipped,
    }

def main():
    parser = argparse.ArgumentParser(description='JSON → Aviutl EXO変換')
    parser.add_argument('--project', default='my-first-project')
    parser.add_argument('--events',  default=None)
    parser.add_argument('--output',  default=None)
    parser.add_argument('--fps',     type=int, default=30)
    args = parser.parse_args()

    # パスが指定されていない場合はGUIを開く
    events_path = args.events
    if not events_path:
        print('[info] 入力ファイルが指定されていないため、選択ダイアログを開きます...')
        events_path = select_file_via_gui()
    
    if not events_path or not os.path.exists(events_path):
        print('[cancel] ファイルが選択されませんでした。', file=sys.stderr)
        return

    # 出力先は入力ファイルと同じ場所に .exo として保存
    output_path = args.output or str(Path(events_path).with_suffix('.exo'))

    print(f'[exo_generator] 変換開始: {events_path}')
    result = generate_exo(events_path, output_path, args.fps)
    
    print(f'[exo_generator] 完了')
    print(f'  出力先     : {result["output"]}')
    print(f'  オブジェクト: {result["objects"]} 個')

if __name__ == '__main__':
    main()