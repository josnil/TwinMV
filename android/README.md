# TwinMV 0.22 安卓开发预览

**安卓运行效果未验证。** 仓库只发布兼容工具，未包含游戏文件、APK、签名密钥或测试存档。请只使用有权使用的本地副本，不要上传打包产物。

0.22 与 PC 构建器共用职业技能、装备词条和套装规则。生成的应用继续使用原包名，版本号为 22。升级前请阅读下方签名说明。

## 双击构建（推荐）

[下载 TwinMV-Android-Offline.exe](https://github.com/josnil/TwinMV/releases/download/v0.22.0/TwinMV-Android-Offline.exe) · [查看版本与 SHA-256](https://github.com/josnil/TwinMV/releases/tag/v0.22.0)

构建器在 Windows 10/11 x64（.NET Framework 4.8）上运行，输出文件在安卓上安装。它内置 Node.js、兼容工具和空白安卓宿主，不下载游戏，不需要配置开发环境。

1. 准备一个新的本地短路径文件夹，建议预留 5 GB 空间。复制上面的 EXE 和两款游戏第一代的原版 APK 各一份。文件名可以自定。只使用可信来源的材料，生成的应用会运行输入包里的游戏脚本。
2. 双击 EXE，等待窗口提示完成。工具按游戏数据识别世界、检查数据库版本、生成双向映射并在本机签名。源 APK 保持不变。文件夹里请勿放其他 APK。
3. 将生成的 **TwinMV-Android.apk** 传到安卓设备，用系统安装程序打开。安装包内已有两个世界，无需另装原版。游戏资源、存档和私钥请勿上传。
4. 需要重建时先把生成包移出输入目录。构建器拒绝覆盖同名输出。命令行可用 **--quiet** 静默构建，成功返回 0，失败返回 1。

### 签名和升级

首次构建会在当前 Windows 账户的 **%LOCALAPPDATA%\TwinMV-Android\identity.dat** 保存签名身份，由 Windows 当前用户保护。构建器不会上传或内置通用私钥。在同一电脑、同一账户保留该文件才能复用签名。切换账户、换机、删除该文件或改用手动构建的密钥，都可能导致安卓无法覆盖安装。请勿为了解决签名冲突直接卸载，卸载会丢失应用内存档。

### 常见问题

| 提示或现象 | 处理方式 |
| --- | --- |
| 缺少或重复游戏 | 确认只有两份不同游戏的 APK，不要放入已生成的双世界 APK。 |
| 找不到 System.json 或数据库不匹配 | 支持的包需要有 assets/www/data/System.json，且七份核心数据库匹配已适配版本。暂不支持二代、分包、加密或不同数据库版本。 |
| 路径异常、无法写入 | 移到可写的本地短路径，避开链接目录，确保磁盘空间充足。 |
| 无法安装或启动 | 检查安卓版本、存储空间、已有应用签名和系统 WebView。不要用唯一存档测试。 |

## 手动构建（开发者）

在 Windows x64 上准备 PowerShell 7、Node.js、Python 3.11 以上、JDK 17、Android SDK Platform 35 和 Build Tools 35.0.0。将 JAVA_HOME 和 ANDROID_HOME 分别指向 JDK 与 Android SDK。构建脚本直接调用 SDK 工具，无需 Gradle。

1. 按[项目首页](../README.md)准备两份独立游戏目录与 NW.js。使用仓库根目录的 install.cjs 生成全新的 Windows 输出目录。NW.js 只用于准备这一步的构建输入。
2. 不要启动输出目录。确认其中有 build/twin.js、build/0/www、build/1/www 和规则文件，且没有 User、存档、链接或私人文件。打包器会收录两份 www 中支持的文件。
3. 在仓库根目录运行以下命令，将示例路径换成实际生成目录。构建过程中建议预留至少 4 GB 空间。

    pwsh -NoProfile -File ./android/build.ps1 -BuildDir 'D:\TwinMV-Fresh\build'

输出为 android/TwinMV-0.22-local.apk。脚本使用本地生成的 signing.p12 和 signing.pass，妥善保管两者，勿提交或分享。保留相同密钥才能覆盖安装后续版本。重新构建前先把旧 APK 移出输出路径。脚本在已有结果时中止。

## 操作设计

- 最低系统版本声明为 Android 8.0，目标 Android 15。需要支持现代 JavaScript 和 WebGL 的系统 WebView。尚未确定实际可运行的最低系统版本。
- 横屏启动后选择世界。没有本地档时进入新游戏，已有本地档时自动尝试读取 1 号档。
- 在可自由操作的地图上点「旅伴」打开 F6 面板，点「保存」写入本世界单槽并发布队伍，点「穿越」先保存再加载另一世界。「返回」对应取消键，箭头收起或展开操作栏。
- 两界在同一应用内切换页面，使用各自的存档目录和一套共享快照。应用未申请联网或外部存储权限。卸载或清除应用数据会移除本地进度，当前没有对外导出功能。请不要导入唯一一份旧进度。

## 已知限制

没有完成安卓设备安装和游戏流程验收。可能出现首启耗时、资源加载失败、布局遮挡、音乐无法播放、触控无响应或存读档失败。请勿将预览版作为唯一游玩环境。反馈时注明系统版本、WebView 版本、世界、地图和复现步骤，无需提供游戏文件或个人存档。

## 从源码打包离线构建器

维护者可用上面的 JDK 和 SDK，加上 .NET Framework 4.8、PowerShell 7、Windows x64 版 Node.js 24 和该 Node.js 版本的官方 LICENSE，在仓库根目录运行以下命令。输出目录必须尚不存在。

    pwsh -NoProfile -File ./android/offline/package.ps1 -OutputDir D:\TwinMV-Builder -NodeLicense D:\NodeDist\LICENSE

发布时仅选择 TwinMV-Android-Offline.exe。构建器内置相应的 Node.js 许可文本，分发时请保留。源代码与许可见 [Node.js v24.15.0](https://github.com/nodejs/node/tree/v24.15.0)。本地生成的安装包使用 [APK 签名方案 v2](https://source.android.com/docs/security/features/apksigning/v2)。
