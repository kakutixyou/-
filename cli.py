import subprocess

def menu():
    print("================================")
    print(" My Video Editor Dev Tools")
    print("================================")
    print("1. 人物トラッキング")
    print("2. EXO書き出し")
    print("3. プロキシ生成")
    print("4. 依存更新")
    print("q. 終了")

while True:
    menu()
    choice = input("番号を選択 > ")

    if choice == "1":
        subprocess.run([
            "python",
            "python/ai/person_tracker.py",
            "--project", "my-first-project"
        ])

    elif choice == "2":
        fps = input("FPS (default 30): ") or "30"
        subprocess.run([
            "python",
            "python/video/exo_generator.py",
            "--project", "my-first-project",
            "--fps", fps
        ])

    elif choice == "3":
        vid = input("動画パス: ")
        subprocess.run([
            "python",
            "python/video/proxy_maker.py",
            "--video", vid,
            "--project", "my-first-project"
        ])

    elif choice == "4":
        subprocess.run([
            "python", "-m", "pip",
            "install", "-r",
            "python/requirements.txt"
        ])

    elif choice.lower() == "q":
        break