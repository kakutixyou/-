import { ChildProcess, spawn } from 'child_process'
import path from 'path'
import { app } from 'electron'

// ==========================================
// Pythonなど子プロセスのライフサイクルを管理
// ==========================================
export class ProcessManager {
  private processes: Map<string, ChildProcess> = new Map()

  // ==========================================
  // Pythonスクリプトを実行して結果を返す
  // ==========================================
  async runPython(
    scriptName: string,
    args: string[] = [],
    onStdout?: (data: string) => void
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const pythonPath = this.getPythonPath()
      const scriptPath = this.getScriptPath(scriptName)

      console.log(`[ProcessManager] Running: ${pythonPath} ${scriptPath} ${args.join(' ')}`)

      const proc = spawn(pythonPath, [scriptPath, ...args], {
        cwd: path.dirname(scriptPath),
      })

      const processId = `python-${Date.now()}`
      this.processes.set(processId, proc)

      let output = ''
      let errorOutput = ''

      proc.stdout.on('data', (data: Buffer) => {
        const text = data.toString()
        output += text
        onStdout?.(text)
      })

      proc.stderr.on('data', (data: Buffer) => {
        errorOutput += data.toString()
        console.error(`[Python stderr] ${data}`)
      })

      proc.on('close', (code) => {
        this.processes.delete(processId)
        if (code === 0) {
          resolve(output.trim())
        } else {
          reject(new Error(`Python script failed (code ${code}): ${errorOutput}`))
        }
      })

      proc.on('error', (err) => {
        this.processes.delete(processId)
        reject(err)
      })
    })
  }

  // ==========================================
  // Pythonのパスを環境に応じて取得
  // ==========================================
  private getPythonPath(): string {
    if (app.isPackaged) {
      // パッケージ済みの場合はextraResourcesに同梱したPythonを使う
      return process.platform === 'win32'
        ? path.join(process.resourcesPath, 'python', 'python.exe')
        : path.join(process.resourcesPath, 'python', 'bin', 'python3')
    }
    // 開発時はシステムのpython3を使う
    return process.platform === 'win32' ? 'python' : 'python3'
  }

  // ==========================================
  // Pythonスクリプトのパスを取得
  // ==========================================
  private getScriptPath(scriptName: string): string {
    if (app.isPackaged) {
      return path.join(process.resourcesPath, 'python', scriptName)
    }
    return path.join(app.getAppPath(), 'python', scriptName)
  }

  // ==========================================
  // 全プロセスを終了（アプリ終了時に呼ぶ）
  // ==========================================
  killAll(): void {
    this.processes.forEach((proc, id) => {
      console.log(`[ProcessManager] Killing process: ${id}`)
      proc.kill()
    })
    this.processes.clear()
  }
}
