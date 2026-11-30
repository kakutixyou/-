#!/usr/bin/env python3
"""
動画のシーン切り替わりを検出してタイムスタンプリストを返す
呼び出し: python scene_detector.py /path/to/video.mp4
出力: [0.0, 12.4, 35.7, ...]  (秒)
"""
import sys, json

def main():
    video_path = sys.argv[1] if len(sys.argv) > 1 else ''

    try:
        from scenedetect import open_video, SceneManager
        from scenedetect.detectors import ContentDetector

        video   = open_video(video_path)
        manager = SceneManager()
        manager.add_detector(ContentDetector(threshold=27.0))
        manager.detect_scenes(video)

        timestamps = [scene[0].get_seconds() for scene in manager.get_scene_list()]
        print(json.dumps(timestamps))

    except ImportError:
        print('[scene_detector] scenedetect not installed, returning mock', file=sys.stderr)
        # モック: 10秒ごとにシーンがあると仮定
        print(json.dumps([0.0, 10.0, 20.0, 30.0]))

if __name__ == '__main__':
    main()
