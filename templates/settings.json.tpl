{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node .qoder/hooks/auto-git-add.mjs baseline",
            "name": "auto-git-add-baseline",
            "timeout": 30
          }
        ]
      },
      {
        "hooks": [
          {
            "type": "command",
            "command": "node .qoder/hooks/inject-context.mjs",
            "name": "inject-active-context",
            "timeout": 10
          }
        ]
      }
    ],
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node .qoder/hooks/auto-git-add.mjs baseline",
            "name": "auto-git-add-baseline",
            "timeout": 30
          }
        ]
      }
    ],
    "PreCompact": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node .qoder/hooks/memory-ledger.mjs",
            "name": "memory-ledger-precompact",
            "timeout": 15
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node .qoder/hooks/auto-git-add.mjs stage",
            "name": "auto-git-add-stage",
            "timeout": 30
          }
        ]
      },
      {
        "hooks": [
          {
            "type": "command",
            "command": "node .qoder/hooks/memory-ledger.mjs",
            "name": "memory-ledger-stop",
            "timeout": 15
          }
        ]
      },
      {
        "hooks": [
          {
            "type": "command",
            "command": "powershell -NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File \".qoder/hooks/notify.ps1\"",
            "name": "win-task-done",
            "statusMessage": "发送完成提醒",
            "async": true,
            "timeout": 30
          }
        ]
      }
    ]
  }
}
