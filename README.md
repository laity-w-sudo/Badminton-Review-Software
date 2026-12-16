# 中羽在线复盘

制作人 **Laity**　｜　**1.0.0 · 2026.12.16**

[在手机上打开](https://laity-w-sudo.github.io/Badminton-Review-Software/)　·　[Android APK](https://github.com/laity-w-sudo/Badminton-Review-Software/releases/latest)　·　[反馈问题](https://github.com/laity-w-sudo/Badminton-Review-Software/issues)

## 手机安装

- 安卓可直接下载发布页的 APK，按系统提示完成安装。建议使用已更新的 Android System WebView。系统最低版本为 Android 8，实际运行还需要现代 WebView 和 WebGL 支持。
- iPhone 请用 Safari 打开上方链接，轻点分享，选择“添加到主屏幕”。若出现“作为网页 App 打开”，请开启。首次从主屏幕启动时保持联网，等待本地推理模型下载完成。此方式无需电脑。苹果原生工程还需要配置签名，当前未提供签名 IPA。
- 应用启动后会联网查询新版本，也可从“我的”点“检查更新”。安卓由系统下载并确认安装，网页 App 会下载更新后刷新。当前版本不支持关闭应用后的系统推送通知。

## 第一次复盘

1. 先用首页的教学示例试试慢放、切换球员和球路数据。示例是模拟数据。
2. 个人挥拍请选持拍手，斜后方拍全身体和球拍。对局请选单打、男双、女双或混双，在底线后方固定横拍，保留完整场线。推荐 H.264 MP4 原速视频，先用 10–30 秒短片。
3. 导入后选播放区间。对局建议暂停在场线可见的位置，依次点近左、近右、远右和远左的双打外线角。根据开局位置给球员命名。
4. 分析后可选实拍与模拟双屏、仅模拟或实拍，支持变速、循环、前后微调、拆分与合并。切换球员查看对应建议。对局未检出连续球路时，点“手动标球路”，输入原视频击球、接球或落地时间，在俯视场地点起点与终点，并按实际情况填写两端高度。
5. 复看最后一拍，确认关键球员及制胜原因。历史报告保存在本地，重新打开可关联同名、同时长的原视频。卸载或清理应用数据会清除记录。分享按钮可导出文字报告。

## 分析方法与边界

- MediaPipe 在设备上推断姿态。个人模式分析持拍侧肩肘腕、髋膝踝与躯干倾角，手腕相对肩的位置变化用于寻找动作峰值。侧视投影和遮挡会影响关节角度。
- 对局约每秒检查 15 帧，姿态采样约每秒 4 帧。按运动间隔切分候选回合，根据场地单应变换和相邻姿态关联球员。混双按位置识别，不推断性别。多人交叉、步出画面、镜头移动及长视频容易影响效果，建议分段分析。
- 自动球路依赖亮点连续性和两端挥拍证据，以脚下投影近似平面位置。模型假定水平速度指数衰减、竖直方向作抛体运动。起止高度默认 1.8 米和 1.5 米，可修正。估算球速、离地高度和飞行时间仅供训练参考。未做真实比赛准确率标定。挥拍近景不能提供全场球路。
- 关键人物按末条球路或最后的明显手腕动作提示候选。得分归属请人工确认。缺少证据时只保留可核实的结果和标注入口。
- 视频与分析记录保存在设备端。网站资源和更新从 GitHub 获取。反馈跳转到 GitHub Issues，需登录确认发布，内容公开。请勿在反馈里包含个人隐私。

## 开发与发布

网页和 Android 共用 docs 目录。使用 HTTPS 或本地静态服务器提供此目录，需正确返回 mjs 和 wasm 的 MIME 类型。GitHub Pages 的源目录为 main 分支的 /docs。

- 用 Node.js 22 或更新版本执行 `node --test tests/engine.test.mjs`。
- 在 Windows 上准备 JDK 17、Android 35 平台与 Build Tools 35。设置 JAVA_HOME、BUILD_TOOLS（工具目录）、ANDROID_JAR（平台 android.jar 文件）、REVIEW_KEYSTORE（私有 PKCS12 密钥库，别名 laity）和 REVIEW_PASSWORD。执行 `node android/build.mjs`，安装包生成在 build 目录。签名材料单独保管，升级必须沿用同一签名。
- 如需原生 iOS 包，在 macOS 用 XcodeGen 从 ios/project.yml 生成工程，配置开发团队、Bundle ID 和描述文件后归档。该 WKWebView 工程加载同一 HTTPS 站点，首次使用需要联网，未做真机验收。
- 发布更新时先修改 app.mjs、sw.js 缓存版本、version.json 中的版本历史、Android Manifest 中的版本号与递增的 versionCode。用相同密钥构建新版，先在 GitHub Releases 的 vX.Y.Z 下提供 Laity-Review-X.Y.Z.apk，再发布对应的 Pages 代码和更新清单。不要覆盖已发布的版本号。

参见 [第三方组件说明](THIRD_PARTY.md)。
