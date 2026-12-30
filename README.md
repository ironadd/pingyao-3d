# 平遥古城 · 三维游览 ｜ Ancient City of Pingyao

**[在线游览 · Live tour ↗](https://ironadd.github.io/pingyao-3d/)**　·　[山河入境 · Explore China in 3D](https://ironadd.github.io/)

从迎薰门沿南大街走向市楼，切换 18 个机位看城门、票号和民居。<br>
[Look down South Street](https://ironadd.github.io/pingyao-3d/#nandajie) past the hanging lanterns to the City Tower. Move above the rooftops to trace the walls, then inspect the vaulted passages of the six gates.

[![平遥古城三维游览 · Ancient City of Pingyao](https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/pingyao.webp)](https://ironadd.github.io/pingyao-3d/)

[迎薰门](https://ironadd.github.io/pingyao-3d/#yingxun) · [南大街](https://ironadd.github.io/pingyao-3d/#nandajie) · [市楼](https://ironadd.github.io/pingyao-3d/#shilou) · [日升昌](https://ironadd.github.io/pingyao-3d/#rishengchang)

从迎薰门望向城内，切到南大街，沿店铺和灯笼看向市楼。18 个机位覆盖古城六门、票号、县署、寺庙、街巷与民居。

- 六座主城门和六处瓮城外门都建了实际的拱券与门道。四座东西侧城门有各自的标注、取景和分享地址。
- 市楼绘制了随屋面弯曲的「囍」「壽」字样。街市补充了灯笼、流苏、铺面匾额和挑檐，远处民居使用共享瓦纹。
- 房屋、街巷和山体经过概括。民居按固定种子生成，店名和摆设用于表现街景。模型仅供游览与创作，不能用作测绘、修缮或实地导航依据。

## 游览操作

拖动旋转，滚轮或双指缩放，右键或双指平移。点击建筑查看介绍，点击景点名飞往目标。顶部可切换白天和黄昏，开关标注、旋转与自动巡游。点击左上角标题或按 Home 返回全景，方向键左右切换景点，Esc 关闭介绍并停止巡游。选定景点后可直接复制地址栏链接。

## 本地开发

安装 Node.js 20.19 或更高版本，执行下列命令启动 Vite。

```sh
npm ci
npm run dev
```

运行 `npm test` 检查场景和路线。运行 `npm run build` 会先执行测试，再把静态网页写入 `dist/`。在支持 WebGL 2 的浏览器中打开开发或预览服务器。推送到 main 后，GitHub Actions 会重新构建并部署 Pages。

| 文件 | 用途 |
| --- | --- |
| `src/city.js` | 材质、建筑、街区布局与几何合并 |
| `src/architecture.js` | 曲面瓦垄、檐口封边、柱础和分区实例 |
| `src/gates.js` | 拱券、门垛与城墙开口 |
| `src/places.js` | 景点介绍、标注锚点与取景 |
| `src/navigation.js` | 建筑高度网格及跨景点飞行路线 |
| `src/explorer.js` | 镜头控制、日夜切换、标注避让和按需绘制 |
| `test/scene.test.js` | 真实网格生成、屋底朝向、门道通行和横竖屏飞行测试 |

测试用射线从两个方向沿门道左、中、右三条线检查主要墙体。每种屏幕比例测试 306 条有向路线，沿途根据高度网格抬升相机。测试没有覆盖自由操作时所有可能的角度，也不检验史实精度。

## 授权

项目原创内容采用 [MIT 许可证](LICENSE)。使用或分发时请保留版权和许可声明。Three.js 及其附加组件的声明见 [Three.js 许可](public/THREE-LICENSE.txt)。

## 下一站 · Where to next?

<table>
<tr>
<td align="center" width="33%"><a href="https://ironadd.github.io/gugong-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/gugong.webp" alt="故宫 · The Forbidden City"><br><strong>故宫</strong><br><sub>The Forbidden City</sub></a><br><a href="https://github.com/ironadd/gugong-3d">源码 · Code</a></td>
<td align="center" width="33%"><a href="https://ironadd.github.io/fujian-tulou-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/tulou.webp" alt="福建土楼 · He’an Lou"><br><strong>福建土楼</strong><br><sub>He’an Lou</sub></a><br><a href="https://github.com/ironadd/fujian-tulou-3d">源码 · Code</a></td>
<td align="center" width="33%"><a href="https://ironadd.github.io/beiyue-hengshan-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/beiyue-hengshan.webp" alt="北岳恒山 · Mount Heng, Shanxi"><br><strong>北岳恒山</strong><br><sub>Mount Heng, Shanxi</sub></a><br><a href="https://github.com/ironadd/beiyue-hengshan-3d">源码 · Code</a></td>
</tr>
</table>

**[山河入境 · 数字中国 3D 山河](https://ironadd.github.io/)**　·　[查找游线 · Find a route](https://ironadd.github.io/#routes)　·　[系列索引 · All 35 projects](https://github.com/ironadd/ironadd.github.io)

---

**[访问统计说明 · Privacy](https://ironadd.github.io/privacy.html)**　官方演示页只按日期和项目汇总浏览次数，不设置统计 Cookie。自行部署的副本不会上报。

The official demo counts page views by day and project. No analytics cookies. Self-hosted copies do not report.
