---
AIGC:
  ContentProducer: '001191110102MAD55U9H0F10002'
  ContentPropagator: '001191110102MAD55U9H0F10002'
  Label: '1'
  ProduceID: '13dc19c4-9295-486a-8aa5-3e6eb7db1c39'
  PropagateID: '13dc19c4-9295-486a-8aa5-3e6eb7db1c39'
  ReservedCode1: '144f918b-66a8-458b-baec-8b7c539a88c2'
  ReservedCode2: '144f918b-66a8-458b-baec-8b7c539a88c2'
---

# LinguaTrip · 语旅

> 不是背单词，是体验世界 —— 零基础旅行场景学习 App

支持日语、韩语、英语 3 种语言，东京、首尔、伦敦 3 座城市，9 个旅行场景。课程进度、词汇复习和成就保存在本机，无需注册。

## 核心功能

| 功能 | 说明 |
| --- | --- |
| 场景对话 | 9 个分支对话场景，选择回应后进入对应表达 |
| 跟读练习 | 设备 TTS 示范 + 用户自行跟读确认；不录音、不自动评分 |
| 课程续学 | 退出后保留当前场景进度，可从上次位置继续 |
| 间隔复习 | 只复习已学词汇；答对延后、答错约 10 分钟后再次到期 |
| 文化精灵 | 34 个字符精灵，完成关联课程后解锁，描红或输入字符收集 |
| 能力护照 | 邮戳、徽章、已学词汇、跟读句数和复习轮数 |
| 成果分享 | 生成真实 PNG 成果卡；网页下载，Android 调用系统分享 |
| 设置与隐私 | 昵称、减少动态效果、导出 JSON、清除本机数据、应用内隐私政策 |
| 离线优先 | Web 端 Service Worker 缓存应用壳；Android 资源随包离线可用 |

## 技术栈

- React 19 + TypeScript + Vite 8 + Tailwind CSS 3 + Zustand
- Capacitor 7 Android，minSdk 23，targetSdk / compileSdk 36
- Web Speech API 语音示范；无麦克风权限、无自动发音评分
- Vitest 单元测试；oxlint；Android Lint；GitHub Actions 发布检查

## 快速开始

```bash
npm install
npm run dev
```

发布前检查：

```bash
npm run release:check
```

该命令依次执行 lint、单元测试和生产构建。

## Android 构建

需要 JDK 17+（推荐 21）、Android SDK Platform 36 与 Build Tools 36。

```bash
npm run android:sync
cd android
# Windows
gradlew.bat assembleDebug bundleRelease lintRelease
# macOS / Linux
./gradlew assembleDebug bundleRelease lintRelease
```

产物：

- 调试 APK：`android/app/build/outputs/apk/debug/app-debug.apk`
- 发布 AAB：`android/app/build/outputs/bundle/release/app-release.aab`

### 正式签名

仓库不保存正式签名密码。复制 `android/keystore.properties.example` 为 `android/keystore.properties`，填写本机密钥路径与密码后再构建发布包。该文件已被 `.gitignore` 忽略。

曾提交到仓库或公开过的密钥不应继续用于正式发布；请生成并妥善保管新的专用上传密钥。

## 上架前仍需人工完成

1. 使用正式密钥签名 AAB，并在真机完成安装、语音、分享、返回键和离线回归。
2. 将 `public/privacy.html` 部署到可公开访问的 HTTPS 地址，并填入 Play Console 商品详情。
3. 完成 Play Console 的数据安全、内容分级、目标受众、广告声明和商品详情。
4. 准备商店图标、feature graphic、手机截图等商店素材。
5. 按开发者账号类型完成内部测试/封闭测试要求后再申请正式发布。

## 设计原则

- 真实反馈：不展示随机或模拟发音分数。
- 低压力学习：每课约 5–6 分钟，首课 5 个词汇。
- 本地优先：无账号、无广告、无第三方统计 SDK。
- 明确授权：成果卡和学习记录只在用户主动操作时保存或分享。

## License

MIT

> AI生成
