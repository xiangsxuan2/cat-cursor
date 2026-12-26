# 猫猫大劫案 · 午夜厨房

使用 .NET 10 SDK，在 mobile 目录用 PowerShell 运行 `./Play.ps1`。
多网卡环境可指定电脑无线网卡地址，例如 `./Play.ps1 -Address 192.168.0.113`。
手机接入同一局域网，用浏览器扫描生成的 join.png。预览期间保持电脑开机，按 Ctrl+C 停止。
服务仅用于可信局域网，端口为 TCP 5187，无登录保护。

按住并拖动，引导小猫在 45 秒内收集五条鱼并回到橙色猫窝。碰到任一机器人或超时即失败。

Game/Game.cs 负责移动、胜负和动画，引用 windows 下的数学、骨骼、姿态和造型代码。
Game/wwwroot/play.js 处理触摸输入和 Canvas 绘制。Preview 只提供发布目录 dist/wwwroot 中的静态资源。
这是手机浏览器原型，尚未接入微信或抖音小游戏 SDK。
