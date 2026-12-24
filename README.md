# 黄埠飞织鞋 · Shopify 独立站三风格交互演示与主题交付包

本项目是面向黄埠飞织鞋海外独立站的第一期高质感视觉与交互方案，包含一套总览导航页、三套可直接实机点击的风格独立站（VIVAIA 暖街、Rothy's 摩登杂志、Allbirds 轻量化科技）、一个纯前端 TypeScript 四层 3D 爆炸解剖引擎，以及可直接导入后台的 Shopify Online Store 2.0 主题起步包。

全站零境外字体与第三方外链依赖，所有价格均以 `AUD / AED / GBP / USD` 代码展示，打开浏览器或部署至 GitHub Pages 即可秒开预览。

## 在线预览地址（GitHub Pages）

- **总览画廊（Hub）**：https://tgrocp.github.io/flyknit-shopify-showcase/
- **方向 01 · VIVAIA 阳光街头风**：https://tgrocp.github.io/flyknit-shopify-showcase/vivaia/
- **方向 02 · Rothy's 摩登杂志风**：https://tgrocp.github.io/flyknit-shopify-showcase/rothys/
- **方向 03 · Allbirds 轻量化科技风**：https://tgrocp.github.io/flyknit-shopify-showcase/allbirds/
- **独立全屏 · 3D 爆炸解剖实验室**：https://tgrocp.github.io/flyknit-shopify-showcase/3d-lab.html

> 提示：3D 解剖实验室支持网址参数直达不同初始状态，例如 `?color=cherry&explode=90&splash=1&theme=dark&lang=zh`。

## 目录结构说明

```text
flyknit-shopify-showcase/
├── docs/                                # GitHub Pages 静态发布目录（零构建直接托管）
│   ├── index.html                       # 总览门户页（3 风格入口 + 实时 3D + 6 张提案稿灯箱）
│   ├── 3d-lab.html                      # 独立全屏 3D 解剖实验室
│   ├── vivaia/                          # 方向 01：暖燕麦街拍风独立站（含设计师标注开关）
│   ├── rothys/                          # 方向 02：午夜蓝砂岩画册风独立站
│   ├── allbirds/                        # 方向 03：雾白科技与水珠物理测试独立站
│   ├── js/flyknit-3d-widget.js          # 编译产物：无依赖 3D 解剖引擎脚本
│   ├── css/flyknit-3d-widget.css        # 全量 .fk3d-* 作用域样式，不污染宿主站点
│   └── assets/                          # 41 张压缩实拍级素材与 4 层透明通道 PNG
├── src/3d/                              # TypeScript 3D 解剖引擎源码
│   ├── types.ts                         # 配置项、配色与图层类型定义
│   ├── physics.ts                       # 弹簧阻尼分层与荷叶防泼水水珠弹跳物理计算
│   ├── layers.ts                        # 四层结构数据与中英双语标注
│   └── widget.ts                        # 挂载器、手势拖拽、视角联动与销毁清理逻辑
├── shopify-theme/                       # Shopify Online Store 2.0 模块化主题源码
│   ├── layout/theme.liquid              # 主题外框与全局样式变量注入
│   ├── sections/                        # 首屏、购买区、3D 爆炸区、实证宫格、穿搭图册分区
│   ├── templates/                       # 首页与飞织鞋商品详情页 JSON 模板
│   ├── config/                          # 后台三套品牌配色预设与配置项定义
│   ├── assets/                          # 主题样式、3D 组件及 7 张透明分层 PNG
│   └── README_SHOPIFY_IMPORT.md         # 后台上传与配置中文分步指南
├── dist/
│   └── flyknit-shopify-2.0-theme.zip    # 可直接上传至 Shopify 后台的主题压缩包（约 1.3 MB）
└── scripts/
    ├── prepare_assets.py                # 原图智能去边、渐进式 JPEG 压缩与透明图校验脚本
    ├── build-3d.mjs                     # 使用 Node 原生类型剥离构建 3D 组件的脚本
    └── package-theme.mjs                # 校验 Liquid/JSON 配置并重新打包主题 zip 的脚本
```

## 本地构建与重新打包命令

本仓库无需安装庞大的第三方打包工具链（Node v22+ / v26 原生可执行）：

```bash
# 1. 修改 src/3d/*.ts 后，重新构建浏览器端 3D 解剖引擎（同步输出到 docs/js/）
node scripts/build-3d.mjs

# 2. 修改 shopify-theme/ 分区或素材后，校验配置并重新生成可上传的主题压缩包
node scripts/package-theme.mjs
```

如需在本地通过浏览器预览 `docs/`，任意静态服务器均可启动，例如：

```bash
python3 -m http.server 8080 --directory docs
```

## 为什么第一期采用 TypeScript 3D 爆炸解剖，而不是 Blender 建模？

第一期的核心目标是**用最快速度完成审美拍板与海外独立站实机验证**，而不是把时间耗在重资产三维建模上：

1. **交付周期从数周缩短到一天**：鞋面飞织孔洞纹理、后跟海绵软枕与鞋底纹路如果用 Blender 从零建高精度模型、展 UV、烘贴图，单双鞋就需要大量美术工时；改用 4 张带透明通道的高清实拍级分层图叠加 TypeScript 弹簧物理与视差透视，几小时内即可上线真实交互。
2. **换色成本极低**：只需替换顶层帮面透明 PNG，即可瞬间在鼠尾草绿、复古樱桃红、午夜海蓝、暖燕麦米四色间秒切，并与页面购买区的色板双向联动。
3. **加载极快、手机不发烫**：整套引擎加上 7 张透明分层图仅 1.3 MB 左右，不加载几百 KB 的 WebGL 引擎与几十 MB 的 `.glb` 模型，海外 4G 网络与普通手机浏览器都能流畅拖动和看水珠弹跳。
4. **平滑衔接第二期**：组件接口（`window.mountFlyKnit3D`）与 Shopify 2.0 分区已经解耦，等主推款式通过测款验证后，第二期再针对爆款单独做重资产三维渲染也不浪费任何现有代码。

## 拒绝模板感：四条视觉升级原则

为避免海外独立站做成千篇一律的“白底货架表格”，三套风格页统一落地了四项升级：

1. **用色块与版式节奏打破单调白底**：通过深炭画廊、暖燕麦内容区、砂岩留白与雾白实验区的明暗交替，配合非对称双图首屏和 2x2 实证格，建立品牌杂志般的浏览呼吸感。
2. **用一秒看懂的实物实证替代空洞口号**：不堆砌抽象形容词，直接呈现咖啡泼溅滚落、整鞋 180 度对折装进托特包、冷水轻柔机洗、以及 4 毫米后跟防磨软枕微距，让海外买家一眼建立材质信任。
3. **色板、主图与 3D 爆炸结构双向联动**：在购买区点选任意颜色，商品图库与内嵌 3D 拆解鞋面同步换色；在 3D 区切换配色也会自动回写购买区，减少页面割裂感。
4. **全站零外部字体依赖与渐进式图片优化**：全站采用精心调校的系统衬线与无衬线字体组合，图片全部经过去白边裁切与渐进式压缩，兼顾高质感排版与全球打开速度。
