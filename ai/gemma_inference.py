#!/usr/bin/env python3
"""
ローカルLLM（llama.cpp / transformers経由でGemma等）で推論
呼び出し: python gemma_inference.py "動画の構成案を提案してください"
出力: テキスト（提案文）
"""
import sys, json

def main():
    prompt = sys.argv[1] if len(sys.argv) > 1 else 'こんにちは'

    try:
        # llama-cpp-pythonを試みる（GGUFモデル）
        from llama_cpp import Llama
        import os

        model_path = os.environ.get('GEMMA_MODEL_PATH', '')
        if not model_path or not os.path.exists(model_path):
            raise FileNotFoundError('GEMMA_MODEL_PATHが未設定か存在しません')

        llm    = Llama(model_path=model_path, n_ctx=2048)
        output = llm(f'<start_of_turn>user\n{prompt}<end_of_turn>\n<start_of_turn>model\n',
                     max_tokens=512, stop=['<end_of_turn>'])
        print(output['choices'][0]['text'].strip())

    except (ImportError, FileNotFoundError) as e:
        print(f'[gemma_inference] フォールバック: {e}', file=sys.stderr)
        # モック応答
        mock = (
            '【動画構成案】\n'
            '1. オープニング（0:00〜0:15）: タイトルカードとBGMで雰囲気を演出\n'
            '2. 本編前半（0:15〜3:00）: メインコンテンツの紹介\n'
            '3. スポンサーコーナー（3:00〜3:30）: スポンサー読み上げ\n'
            '4. 本編後半（3:30〜8:00）: 詳細解説\n'
            '5. エンディング（8:00〜9:00）: まとめとチャンネル登録の呼びかけ'
        )
        print(mock)

if __name__ == '__main__':
    main()
