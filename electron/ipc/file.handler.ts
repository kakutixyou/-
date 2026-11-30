// ============================================================
// electron/ipc/file.handler.ts
// ============================================================
import { IpcMain, dialog, shell } from 'electron' // 💡 shell を追加
import fs   from 'fs'
import path from 'path'
import { IPC } from '../../shared/constants/ipc-channels'
import type { IPCResult, SaveProjectArgs, OpenDialogResult } from '../../shared/types/ipc.types'
import type { Asset, Project } from '../../shared/types/project.types'

export function registerFileHandlers(ipcMain: IpcMain) {

  // --- 💡 [NEW] 外部エディタ / リファレンスHTML を開くハンドラー ---
  ipcMain.handle('app:open-external-editor', async (_, projectId: string, eventId: string, kind: string) => {
    console.log(`🚀 [IPC] Opening reference for kind: ${kind} (ID: ${eventId})`);

    try {
      // 開発時は process.cwd() がプロジェクトルート（my-video-editor）を指します
      const rootDir = process.cwd();
      const refDir = path.join(rootDir, '0_references');

      // 種類（kind）に応じて開くファイルを分岐
      let fileName = 'AssetBrowser-reference.html'; // デフォルト
      
      switch (kind) {
        case 'caption': 
          fileName = 'CaptionEditor-reference.html'; 
          break;
        case 'effect':  
          fileName = 'VideoPreview-reference.html'; 
          break;
        case 'sponsor': 
          fileName = 'ExportPanel-reference.html'; 
          break;
        case 'layout':  
          fileName = 'LayoutPicker-reference.html'; 
          break;
        case 'audio':
          // 必要に応じて Audio 用の参照を追加可能
          fileName = 'AssetBrowser-reference.html'; 
          break;
      }

      const fullPath = path.join(refDir, fileName);

      if (fs.existsSync(fullPath)) {
        console.log(`✅ [IPC] Found file: ${fullPath}`);
        // OS標準の関連付けられたアプリ（通常はブラウザ）でファイルを開く
        await shell.openPath(fullPath);
        return { ok: true };
      } else {
        console.warn(`⚠️ [IPC] Reference file not found: ${fullPath}`);
        return { ok: false, error: `File not found: ${fileName}` };
      }
    } catch (e) {
      console.error("❌ [IPC] Failed to open external editor:", e);
      return { ok: false, error: String(e) };
    }
  });

  // --- ダイアログ選択の追跡 ---
  ipcMain.handle(IPC.FILE.OPEN_DIALOG, async (_, filters): Promise<OpenDialogResult> => {
    console.log("📂 [IPC] OPEN_DIALOG requested");
    const result = await dialog.showOpenDialog({
      properties: ['openFile', 'multiSelections'],
      filters: filters ?? [
        { name: 'メディア', extensions: ['mp4','mov','avi','mkv','webm','mp3','wav','aac','png','jpg','jpeg','gif','webp'] },
      ],
    });
    console.log(`✅ [IPC] User selected ${result.filePaths.length} files`);
    return result;
  })

  // --- プロジェクト保存の追跡 ---
  ipcMain.handle(IPC.FILE.SAVE_PROJECT, async (_, args: SaveProjectArgs): Promise<IPCResult> => {
    console.log("💾 [IPC] SAVE_PROJECT requested:", args.outputPath);
    try {
      fs.mkdirSync(path.dirname(args.outputPath), { recursive: true })
      fs.writeFileSync(args.outputPath, JSON.stringify(args.project, null, 2), 'utf-8')
      console.log("✨ [IPC] Save Success!");
      return { ok: true }
    } catch (e) {
      console.error("❌ [IPC] Save Failed:", e);
      return { ok: false, error: String(e) }
    }
  })

  // --- プロジェクト読み込みの追跡 ---
  ipcMain.handle(IPC.FILE.LOAD_PROJECT, async (_, filePath: string): Promise<IPCResult<Project>> => {
    console.log("📖 [IPC] LOAD_PROJECT requested for:", filePath);
    try {
      if (!fs.existsSync(filePath)) {
        console.warn("⚠️ [IPC] File does not exist:", filePath);
        return { ok: false, error: "File not found" };
      }

      const raw = fs.readFileSync(filePath, 'utf-8')
      const data = JSON.parse(raw);
      
      console.log("✅ [IPC] JSON parse success. Project Name:", data.name || "Untitled");
      console.log("📊 [IPC] Assets count:", data.assets?.length ?? 0);

      return { ok: true, data }
    } catch (e) {
      console.error("❌ [IPC] Load Failed:", e);
      return { ok: false, error: String(e) }
    }
  })

  // --- アセット情報取得の追跡 ---
  ipcMain.handle(IPC.FILE.GET_ASSET_INFO, async (_, filePath: string): Promise<IPCResult<Asset>> => {
    console.log("🔍 [IPC] GET_ASSET_INFO:", path.basename(filePath));
    try {
      const stat = fs.statSync(filePath)
      const ext  = path.extname(filePath).toLowerCase().slice(1)
      const type = resolveAssetType(ext)
      const asset: Asset = {
        id:        `asset-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,
        name:      path.basename(filePath),
        type,
        path:      filePath,
        createdAt: stat.birthtime.toISOString(),
      }
      console.log(`✅ [IPC] Asset identified as: ${type}`);
      return { ok: true, data: asset }
    } catch (e) {
      console.error("❌ [IPC] Asset Info Failed:", e);
      return { ok: false, error: String(e) }
    }
  })

  // --- サムネイル生成の追跡 ---
  ipcMain.handle(IPC.FILE.GENERATE_THUMBNAIL, async (_, filePath: string, timeSec = 1): Promise<IPCResult<string>> => {
    console.log(`🖼️ [IPC] GENERATE_THUMBNAIL for ${path.basename(filePath)} at ${timeSec}s`);
    try {
      const { spawn } = await import('child_process')
      const thumbDir  = path.join(path.dirname(filePath), '.thumbs')
      if (!fs.existsSync(thumbDir)) fs.mkdirSync(thumbDir, { recursive: true })

      const thumbPath = path.join(thumbDir, `${path.basename(filePath)}_${timeSec}s.jpg`)

      await new Promise<void>((resolve, reject) => {
        // 注: ffmpeg が環境変数にあることが前提。bin/ffmpeg.exe を使う場合はパスを修正してください
        const proc = spawn('ffmpeg', [
          '-y', '-ss', String(timeSec), '-i', filePath,
          '-vframes', '1', '-q:v', '3', '-vf', 'scale=160:-1',
          thumbPath,
        ])
        proc.on('close', code => {
          if (code === 0) {
            console.log("✅ [IPC] Thumbnail generated:", thumbPath);
            resolve();
          } else {
            console.error("❌ [IPC] FFmpeg exited with code:", code);
            reject(new Error(`ffmpeg exit ${code}`));
          }
        })
        proc.on('error', (err) => {
          console.error("❌ [IPC] FFmpeg spawn error:", err);
          reject(err);
        })
      })

      return { ok: true, data: thumbPath }
    } catch (e) {
      return { ok: false, error: String(e) }
    }
  })
}

/**
 * 拡張子からアセット種別を判定
 */
function resolveAssetType(ext: string): Asset['type'] {
  if (['mp4','mov','avi','mkv','webm','flv'].includes(ext)) return 'video'
  if (['mp3','wav','aac','ogg','m4a','flac'].includes(ext)) return 'audio'
  return 'image'
}