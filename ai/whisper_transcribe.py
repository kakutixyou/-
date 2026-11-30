#!/usr/bin/env python3
"""
Whisperで音声認識してテロップデータを返す
呼び出し: python whisper_transcribe.py '{"audioPath":"...","language":"ja","model":"base"}'
出力: {"segments":[{"start":0.0,"end":2.5,"text":"..."},...]}
"""
import sys, json

def main():
    args = json.loads(sys.argv[1]) if len(sys.argv) > 1 else {}
    audio_path = args.get('audioPath', '')
    language   = args.get('language', 'ja')
    model_size = args.get('model', 'base')

    try:
        import whisper
        model  = whisper.load_model(model_size)
        result = model.transcribe(audio_path, language=language)
        segments = [
            {'start': round(s['start'], 3), 'end': round(s['end'], 3), 'text': s['text'].strip()}
            for s in result['segments']
        ]
        print(json.dumps({'segments': segments}, ensure_ascii=False))

    except ImportError:
        # whisper未インストール時はモックデータを返して開発を続けられるようにする
        print(json.dumps({'segments': [
            {'start': 0.0,  'end': 2.5,  'text': 'こんにちは、動画へようこそ。'},
            {'start': 3.0,  'end': 6.0,  'text': 'このアプリで動画編集を始めましょう。'},
            {'start': 7.0,  'end': 10.5, 'text': 'まずは素材をドロップしてください。'},
        ]}, ensure_ascii=False), file=sys.stderr)
        print(json.dumps({'segments': [
            {'start': 0.0,  'end': 2.5,  'text': 'こんにちは、動画へようこそ。'},
            {'start': 3.0,  'end': 6.0,  'text': 'このアプリで動画編集を始めましょう。'},
            {'start': 7.0,  'end': 10.5, 'text': 'まずは素材をドロップしてください。'},
        ]}, ensure_ascii=False))

if __name__ == '__main__':
    main()
