# SOLA KNIT · 黄埠飞织鞋海外独立站正式官网与 Shopify 交付仓库

本仓库包含一套可直接面向海外买家访问的 **SOLA KNIT 多页面飞织鞋正式独立站**（托管于 GitHub Pages），同时完整保留了面向内部评审的**中文三风格对比总览（VIVAIA / Rothy's / Allbirds）**、纯前端 **TypeScript 四层 3D 爆炸解剖与防泼水珠物理引擎**、**Shopify 2.0 主题压缩包**以及 **Shopify 一键导入商品表格（84 个规格，自动拉取线上配图）**。

全站零外部字体与第三方脚本依赖，所有商品价格均使用 `AUD / USD / GBP / AED` 货币代码展示，桌面端与手机端均可秒开体验。

## 线上实时访问地址（GitHub Pages）

### 一、正式海外多页面官网（SOLA KNIT）
- **正式官网首页**：https://tgrocp.github.io/flyknit-shopify-showcase/
- **全系列目录与筛选（3 鞋型 × 4 配色 = 12 款）**：https://tgrocp.github.io/flyknit-shopify-showcase/shop.html
- **商品详情页（Aria 方头玛丽珍）**：https://tgrocp.github.io/flyknit-shopify-showcase/product.html?handle=aria-mary-jane
- **商品详情页（Margot 建筑感尖头平底）**：https://tgrocp.github.io/flyknit-shopify-showcase/product.html?handle=margot-pointed-flat
- **商品详情页（Aero 360g 旅行防泼水一脚蹬）**：https://tgrocp.github.io/flyknit-shopify-showcase/product.html?handle=aero-travel-slipon
- **3D 飞织工艺与冷水机洗指南**：https://tgrocp.github.io/flyknit-shopify-showcase/craft.html
- **交互式脚长与宽脚尺码推荐器**：https://tgrocp.github.io/flyknit-shopify-showcase/fit-guide.html
- **全球直邮时效、30 天试穿退换与常见问题**：https://tgrocp.github.io/flyknit-shopify-showcase/policies.html
- **跨页持久购物袋与快捷结账流程**：https://tgrocp.github.io/flyknit-shopify-showcase/checkout.html

### 二、设计团队评审与三风格对比沙盒（完整保留）
- **中文设计总览与资产下载入口**：https://tgrocp.github.io/flyknit-shopify-showcase/design-hub.html
- **方向 01 · VIVAIA 阳光街头风参考站**：https://tgrocp.github.io/flyknit-shopify-showcase/vivaia/
- **方向 02 · Rothy's 摩登杂志风参考站**：https://tgrocp.github.io/flyknit-shopify-showcase/rothys/
- **方向 03 · Allbirds 轻量化科技风参考站**：https://tgrocp.github.io/flyknit-shopify-showcase/allbirds/
- **独立全屏 · 3D 爆炸解剖实验室**：https://tgrocp.github.io/flyknit-shopify-showcase/3d-lab.html

### 三、Shopify 后台一键导入资产（可直接在线下载）
- **Shopify 2.0 主题安装包（约 1.3 MB）**：https://tgrocp.github.io/flyknit-shopify-showcase/downloads/flyknit-shopify-2.0-theme.zip
- **Shopify 一键商品导入表格（3 鞋型 × 4 色 × 7 码，共 84 行规格）**：https://tgrocp.github.io/flyknit-shopify-showcase/downloads/sola-knit-shopify-products-import.csv

> 表格中的 `Image Src` 已指向本仓库 GitHub Pages 的公开高清图链接，上传至 Shopify 后台“产品 -> 导入”后会自动抓取全部商品主图与各色配图，无需手动逐张传图。

## 为什么第一期这样拍板上线？

1. **三套对标风格融合为一套统一主站**：以暖燕麦底色搭配樱桃红主推视觉建立温和高级的第一印象，融入极简杂志感版式与实时 3D 爆炸防泼水演示，避免海外买家打开首页看到“内部对比面板”。
2. **聚焦 3 款主推鞋型 + 4 个常青与爆色组合**：对应惠东黄埠飞织轻量化产线、零海外仓压货直邮打法，主推 2 双 85 折叠加满 2 双免空运运费，抬高单笔客单金额。
3. **纯前端 TypeScript 3D 爆炸解剖替代重建模**：首期免去数周 Blender 建模与贴图周期，直接呈现 4 层拆解、拖拽视差旋转与实时防泼水水珠弹跳效果，并且与商品页色板双向联动。
4. **随时一键衔接正式 Shopify 收款**：`docs/checkout.html` 内置 `window.SOLA_SHOPIFY_DOMAIN` 桥接位，一旦开通自有 Shopify 商店并导入主题包与商品表格，改一行配置即可把购物袋无缝接到正式收款页。

## 本地开发与重建命令

无需安装额外构建依赖（本机 Node v22+ / v26 直接运行）：

```bash
# 1. 修改 src/3d/*.ts 后，重新构建浏览器端 TypeScript 3D 组件
node scripts/build-3d.mjs

# 2. 重新生成 Shopify 一键商品导入 CSV（同时写入 dist/ 与 docs/downloads/）
node scripts/generate-shopify-csv.mjs

# 3. 校验并重新打包 Shopify 2.0 主题 zip
node scripts/package-theme.mjs

# 4. 本地静态预览整站
python3 -m http.server 8080 --directory docs
```
