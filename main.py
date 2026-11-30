#!/usr/bin/env python3
"""
my-video-editor Python バックエンド
ElectronからIPCで各スクリプトが呼ばれる
このファイルは --ping での死活確認に使う
"""
import sys
import json

def main():
    if '--ping' in sys.argv:
        print(json.dumps({'status': 'ok'}))
        return

    print('Usage: python main.py --ping', file=sys.stderr)

if __name__ == '__main__':
    main()
