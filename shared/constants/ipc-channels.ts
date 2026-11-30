// ============================================================
// shared/constants/ipc-channels.ts
// ============================================================
export const IPC = {

  FILE: {
    OPEN_DIALOG:        'file:open-dialog',
    SAVE_PROJECT:       'file:save-project',
    LOAD_PROJECT:       'file:load-project',
    GET_ASSET_INFO:     'file:get-asset-info',
    GENERATE_THUMBNAIL: 'file:generate-thumbnail',
  },

  FFMPEG: {
    EXPORT:              'ffmpeg:export',
    TRIM:                'ffmpeg:trim',
    MERGE:               'ffmpeg:merge',
    CANCEL:              'ffmpeg:cancel',
    PROGRESS:            'ffmpeg:progress',
    CONVERT_FOR_PREVIEW: 'ffmpeg:convert-for-preview',
    PREVIEW_PROGRESS:    'ffmpeg:preview-progress',
  },

  PYTHON: {
    TRANSCRIBE:       'python:transcribe',
    SCENE_DETECT:     'python:scene-detect',
    AI_SUGGEST:       'python:ai-suggest',
    BLENDER_RENDER:   'python:blender-render',
    BLENDER_PROGRESS: 'python:blender-progress',
    LOG:              'python:log',
  },

  UNITY: {
    CONNECT:      'unity:connect',
    DISCONNECT:   'unity:disconnect',
    SEND_PARAMS:  'unity:send-params',
    START_RECORD: 'unity:start-record',
    STOP_RECORD:  'unity:stop-record',
    STATUS:       'unity:status',
  },

  EVENTS: {
    GET_ALL:  'events:get-all',
    SAVE_ALL: 'events:save-all',
    ADD:      'events:add',
    UPDATE:   'events:update',
    DELETE:   'events:delete',
    AT:       'events:at',
    CHANGED:  'events:changed',
  },

  APP: {
    GET_VERSION: 'app:get-version',
    OPEN_EXTERNAL_EDITOR: 'app:openExternalEditor', 
  },

} as const

export type IPCChannel = typeof IPC[keyof typeof IPC][keyof typeof IPC[keyof typeof IPC]]