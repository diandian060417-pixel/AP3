# 光影之间 · LIGHT ATELIER

AP3 光照与纹理场景。原生 **WebGL 2.0 + JavaScript + GLSL ES 3.00**，无 npm 依赖，无构建步骤。以一个开放式材质展厅展示光照、纹理、反射、阴影和拾取。

## 运行与提交

解压后双击 `启动项目.cmd`（需要 Python 3），或在项目目录执行 `python start.py`；也可使用 VS Code Live Server。不要直接用 `file://` 双击 HTML，模块与图片加载需要 HTTP。所有位图都在本地，无外部 CDN、字体或模型依赖。

在线地址：<https://ap3-light-atelier.diandian417.chatgpt.site>。发布状态以交付说明为准。

提交材料：源码 ZIP、本 README、`screenshots/` 的四种光照截图及其他效果图、在线演示网址。`答辩提纲.md` 用于现场演示准备。按课程要求自行填写姓名、学号、班级及工具使用声明。

## 对照课程要求

| 要求 | 本项目实现 |
|---|---|
| 房间或庭院，至少五物体 | 14 个网格对象：地板、两墙、三个展台、铜球、镜面球、环形雕塑、木纹方块、透明球、凹凸样板、挂画和灯带 |
| 方向光＋点光源 | 暖色方向光、带距离衰减的冷色点光源，强度独立调节，点光源可环绕运动 |
| 手写 Phong | `js/shaders.js` 中逐片元实现环境／漫反射／镜面，GLSL uniform 实时更新 |
| 三分量开关与参数 | 光照页独立勾选，四种预设；材质页调漫反射颜色、镜面强度、高光指数 |
| 位图纹理 | 木纹、石材、浮雕及挂画 PNG，经 `texImage2D` 上传并通过 UV attribute 采样 |
| Cubemap 环境贴图 | 六张 PNG 上传至 `TEXTURE_CUBE_MAP_POSITIVE_X + face`，镜面球通过反射向量采样 |
| 两遍阴影贴图 | 深度纹理 FBO 第一遍；第二遍手动深度比较，3×3 PCF；地面接收阴影 |
| 阴影相机参数 | 正交半宽／半高、near、far、bias 和深度贴图分辨率可调 |
| 自行拾取与高亮 | 颜色 ID 离屏渲染＋`readPixels`，金色反向外壳描边，物体材质独立保存 |
| E1 | 凹凸样板切线空间法线贴图；同一视角开／关比较 |
| E2 | 透明玻璃球，标准 alpha blend、透明物体按距离排序并关闭深度写入 |
| E3 | 手写 Blinn–Phong 变体，与 Phong 同场景、同相机、同材质并排显示 |

![展厅总览](screenshots/01-gallery.png)

## 操作

- 鼠标左键拖动旋转，滚轮缩放；轻点网格进行拾取。
- 右侧分“材质／光照／阴影”三页。点选物体会自动切回材质页。也可用物体下拉框选择被遮挡的物体。
- 颜色、镜面强度、高光指数、反射系数、不透明度按物体独立保存；切换物体不会覆盖前一个物体的参数。
- 底部可切总览、镜面反射、法线细节、透明近景。
- R 重置材质、全部实验参数和相机；空格开／关点光源环绕；指南窗口说明操作。
- 窄屏默认收起面板，可点击 + 展开。方向光阴影只随其相机参数变化重算，静态深度图缓存复用。

## Phong 三分量

所有光照向量在**世界坐标系**计算，模型法线通过 `transpose(inverse(mat3(uModel)))` 转换，支持展台等非均匀缩放。位图和漫反射色先转为近似线性空间，光照后做曝光映射和 gamma 输出。

```text
N = 归一化表面法线       L = 指向光源方向
V = 指向相机方向         R = reflect(-L, N)
Ambient  = ka × albedo
Diffuse  = albedo × max(dot(N,L), 0) × lightRadiance
Specular = ks × max(dot(R,V), 0)^shininess × lightRadiance
```

每个光源独立算漫反射和镜面。点光源衰减为 `1 / (1 + 0.09d + 0.032d²)`。背光面不算高光。三分量开关是三个独立 uniform，不是切换整套预设材质；“仅镜面”包含反射环境项，灯带的自发光属于单独的装饰发光项，四种截图中始终保留。

### 四种必交截图

以下四张保持相同相机、物体、光源、参数和视口，只切换三分量开关：

| 只开环境 | 只开漫反射 |
|---|---|
| ![仅环境](screenshots/lighting-ambient.png) | ![仅漫反射](screenshots/lighting-diffuse.png) |

| 只开镜面 | 全开 |
|---|---|
| ![仅镜面](screenshots/lighting-specular.png) | ![全开](screenshots/lighting-all.png) |

## UV 展开与纹理数据流

木纹方块使用六个独立面，每面都有完整的 `[0,1]²` UV，共 24 顶点而非共用八角点，使每面接缝可独立定位。下面画的是面展开关系，不代表六面共用一张图集；每面均采样同一张木纹图片。

![木纹方块 UV 展开和数据流](assets/uv-pipeline.svg)

```text
JavaScript 顶点数据 → VBO → aUV attribute
→ 顶点着色器输出 uv → 光栅化插值
→ 片元 texture(uTexture, uv × uUVScale)
→ 位图色 × 漫反射材质色 → 光照 → 屏幕颜色
```

`renderer.load()` 使用 `gl.texImage2D` 上传 PNG，`UNPACK_FLIP_Y_WEBGL = true` 匹配高 v 对应图片上方；生成 mipmap 降低缩小时的闪烁。石材地面可重复 UV；U/V 默认 REPEAT。Cubemap 上传时恢复 `UNPACK_FLIP_Y_WEBGL = false`，各面方向由生成器的 OpenGL 面约定统一。

## 环境贴图

`assets/env-0.png … env-5.png` 是本项目程序生成的静态展厅环境，顺序为 +X、−X、+Y、−Y、+Z、−Z。生成器把像素转成三维方向后采样连续环境函数，保证相邻面方向一致。片元计算 `reflect(-V,N)` 并用 `samplerCube` 采样，结合简化 Fresnel 与反射系数。镜面球反射的是这份**静态近似环境**，不会实时反射其他可移动物体，也不是屏幕空间反射或光线追踪。

![镜面球 cubemap](screenshots/02-cubemap.png)

## 两遍阴影贴图

![阴影的两遍渲染流程](assets/shadow-passes.svg)

第一遍：创建 `DEPTH_COMPONENT24` 深度纹理，挂到 FBO 的 `DEPTH_ATTACHMENT`，设置无颜色输出。从方向光的正交相机渲染投射阴影的物体，只保留最近深度。光源视投影矩阵用教材 MV.js 的 `ortho / lookAt / mult / flatten` 组合。

第二遍：正常相机渲染。片元的光源坐标经过透视除法和 `[-1,1] → [0,1]` 映射，得到阴影 UV 与当前深度。比较 `currentDepth - bias` 和深度贴图的记录：大于记录时，说明光源视点和此片元之间已有遮挡物。3×3 PCF 对九次比较取均值，得到可见度，只调制方向光直射分量，环境光和另一盏点光仍可贡献亮度。

“阴影”页可复现实验：512 分辨率或扩大正交范围会降低每世界单位的采样密度；bias 太小会产生 acne，太大则影子脱离物体（Peter Panning）。near/far 改变深度范围与裁剪关系。贴图外和光源远近平面外默认不施加该方向光阴影，缩小范围可直接观察覆盖边界。

实现的是方向光阴影。**E2 选择了透明物体分支，没有实现点光源六面阴影**，因此点光源不被遮挡，此处不声称点光阴影已完成。

## 自行颜色编码拾取

鼠标按下与放开移动不超过阈值才触发点击，避免拖动误拾取。离屏建立 `RGBA8 + 深度 renderbuffer` FBO，为每个网格编码唯一红通道 ID；关闭 blending 和 dithering，深度测试保证只读最前面的物体。把 CSS 坐标按画布像素比例换算并翻转 Y 后，用 `readPixels` 取一个像素，解码物体 ID。并排模式将 X 映射回对应半幅视口。选中对象采用放大 1.035 倍的反向外壳、剔除前面和深度测试描边，原始物体照常着色；透明球可见内侧轮廓属于演示近似。

## 选做

**E1 法线贴图**：凹凸样板使用 `normal.png`，RGB 解码到 `[-1,1]`。从世界位置和 UV 的屏幕导数重建切线／副切线基，构造 TBN，把切线空间法线转成世界空间。开关只改变光照法线，不改变几何轮廓，也不执行位移映射。强度滑条缩放法线的 XY 分量。

| 法线贴图开 | 法线贴图关 |
|---|---|
| ![法线开](screenshots/03-normal-on.png) | ![法线关](screenshots/04-normal-off.png) |

**E2 透明物体**：玻璃球用 `SRC_ALPHA / ONE_MINUS_SRC_ALPHA` 混合，先画不透明物体，再将透明对象按相机距离从远到近绘制，关闭深度写入、保留深度测试。透明度可调。没有做真实折射、体吸收或顺序无关透明；透明物体不向深度阴影图投射不透明黑影。

**E3 Blinn–Phong**：用 `H = normalize(L+V)` 和 `max(dot(N,H),0)^n` 替代 Phong 的 R·V。并排模式共享相同相机、场景、光源、材质，仅改变着色模型，使用两个 viewport；为了大致匹配高光宽度，Blinn 指数采用 Phong 指数的 4 倍，这是一种视觉近似，并不表示两者数学等价。

![并排比较](screenshots/05-comparison.png)

## 代码组织与素材

```text
index.html / style.css    页面、面板与自适应布局
js/scene.js              物体、材质、光源、统一参数
js/geometry.js           方块、经纬球、圆环网格
js/shaders.js            手写顶点／片元、深度及拾取着色器
js/renderer.js           纹理上传、cubemap、两遍渲染、颜色拾取
js/main.js               相机、输入、参数联动和视角入口
js/math.js               向量与列主序矩阵
Common/                  教材配套库
assets/                  原创程序生成位图和原理图
tools/generate_assets.py 位图生成器，运行需要 Pillow；演示无需安装 Pillow
screenshots/             真实浏览器截图
```

位图、环境图、几何、UI 和着色器由本项目程序创建，没有使用外部模型或未授权图片。纹理为教学程序生成材质，不宣称实拍照片。教材库保留原始注释，来源：[Edward Angel WebGL Common](https://github.com/esangel/WebGL/tree/master/Common)。矩阵数学代码从本次课程 AP2 配套实现复用；其余核心渲染为 AP3 实现。理论对应用户提供的 Angel & Shreiner《Interactive Computer Graphics》第 8 版 Ch6 光照、Ch7 纹理／环境映射、Ch8 渲染到纹理／阴影。

## 验证与限制

在 Edge / WebGL 2.0 上完成四分量预设、真实屏幕坐标颜色拾取、物体参数独立保存、法线开关、两种高光模型、透明混合、阴影分辨率／偏移调节、拖动和重置的检查。浏览器脚本错误列表为空，`gl.getError() = 0`。截图均由实际运行页面生成。设备与软件渲染会影响帧率。

场景使用教学 Phong 模型，不是能量守恒 PBR；静态 cubemap、透明排序、方向光 PCF 阴影均有上述明确近似。灯带显示发光但不额外参与全局照明。请阅读并理解主要着色器及拾取代码，按课程对引用和工具使用的实际规定提交。
