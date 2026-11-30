#!/usr/bin/env python3
"""
Blenderをバックグラウンド起動してレンダリング
進捗はJSON1行ずつstdoutに出力（ElectronがIPCでRendererに転送する）

呼び出し:
  python blender_controller.py '{"scenePath":"...","outputPath":"...","frameStart":1,"frameEnd":90,"params":{"color":"#ff4400"}}'
出力 (各フレーム):
  {"frame":1,"totalFrames":90,"percent":1}
"""
import sys, json, subprocess, os, tempfile

BLENDER_CANDIDATES = [
    '/Applications/Blender.app/Contents/MacOS/Blender',   # macOS
    r'C:\Program Files\Blender Foundation\Blender 4.1\blender.exe',  # Windows
    'blender',  # Linux / PATH経由
]

def find_blender():
    for p in BLENDER_CANDIDATES:
        if os.path.exists(p):
            return p
    return 'blender'

def make_bpy_script(args: dict) -> str:
    """Blender内部で実行するbpyスクリプトを生成"""
    params     = args.get('params', {})
    output     = args['outputPath']
    frame_start = args.get('frameStart', 1)
    frame_end   = args.get('frameEnd', 90)
    color_hex  = params.get('color', '#ff4400').lstrip('#')
    r = int(color_hex[0:2], 16) / 255
    g = int(color_hex[2:4], 16) / 255
    b = int(color_hex[4:6], 16) / 255

    return f"""
import bpy, math
scene = bpy.context.scene

# マテリアル色を変更
for obj in scene.objects:
    if obj.type == 'MESH' and obj.active_material:
        obj.active_material.diffuse_color = ({r}, {g}, {b}, 1.0)

# カメラ角度
cam_angle = {params.get('cameraAngle', 45)}
if scene.camera:
    scene.camera.rotation_euler[2] = math.radians(cam_angle)

# 出力設定
scene.render.filepath          = {json.dumps(output)}
scene.render.image_settings.file_format = 'FFMPEG'
scene.render.ffmpeg.format     = 'MPEG4'
scene.render.ffmpeg.codec      = 'H264'
scene.render.frame_start       = {frame_start}
scene.render.frame_end         = {frame_end}

bpy.ops.render.render(animation=True)
"""

def main():
    if len(sys.argv) < 2:
        print(json.dumps({'error': '引数がありません'}))
        sys.exit(1)

    args        = json.loads(sys.argv[1])
    frame_start = args.get('frameStart', 1)
    frame_end   = args.get('frameEnd', 90)
    total       = frame_end - frame_start + 1

    blender = find_blender()
    script  = make_bpy_script(args)

    # 一時スクリプトファイルを作成
    with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False, encoding='utf-8') as f:
        f.write(script)
        tmp_path = f.name

    try:
        proc = subprocess.Popen(
            [blender, '--background', args['scenePath'], '--python', tmp_path],
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True
        )
        for line in proc.stdout:
            # "Fra:42 ..." という行からフレーム番号を取得
            if line.startswith('Fra:'):
                try:
                    frame   = int(line.split(' ')[0].replace('Fra:', ''))
                    percent = min(int(((frame - frame_start) / total) * 100), 100)
                    # 進捗をJSON1行で出力 → ElectronがIPCに乗せてRendererへ
                    print(json.dumps({'frame': frame, 'totalFrames': total, 'percent': percent}), flush=True)
                except Exception:
                    pass

        proc.wait()
        if proc.returncode != 0:
            raise RuntimeError(f'Blender exit {proc.returncode}')

    finally:
        os.unlink(tmp_path)

if __name__ == '__main__':
    main()
