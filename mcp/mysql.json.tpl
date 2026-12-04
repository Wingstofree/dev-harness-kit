{
  "mysql": {
    "command": "npx",
    "args": ["-y", "mysql-mcp-server"],
    "env": {
      "MYSQL_HOST": "<由用户提供：数据库地址>",
      "MYSQL_PORT": "3306",
      "MYSQL_USER": "<由用户提供：建议只读账号>",
      "MYSQL_PASSWORD": "<由用户提供：密码>",
      "MYSQL_DATABASE": "<由用户提供：库名>"
    }
  }
}
