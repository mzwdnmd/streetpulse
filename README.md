# 烟火地图 StreetPulse

[打开在线地图](https://mzwdnmd.github.io/streetpulse/) · [下载源码](https://github.com/mzwdnmd/streetpulse/archive/refs/heads/main.zip)

一个不用安装前端依赖的城市商业地图。可用蜜雪冰城、正新鸡排观察平价餐饮集聚，用 14 个茶饮和咖啡品牌的门店结构比较茶咖供给。默认成都数据是固定随机种子生成的 852 个示例点，路网与商圈地名仅供演示。

## 切换城市

点左上角城市名，按省份浏览，或搜索中文、常用拼音、首字母及六位区划码。可试 [长沙](https://mzwdnmd.github.io/streetpulse/#city=430100)、[上海](https://mzwdnmd.github.io/streetpulse/#city=310000) 和 [成华区](https://mzwdnmd.github.io/streetpulse/#city=510108)。切换地区会清空上个地区的样本，只看地图不用登录。选择“查询高德门店”会带入该地区，也可以选区县、查询 OSM 或导入门店文件。点击“返回成都模拟数据”恢复演示。

- 目录收录 380 个城市及地区、2,809 个下级地点。名称与编码参考 [行政区划数据](https://github.com/modood/Administrative-divisions-of-China)，定位参考[和风天气常用地区表](https://github.com/qwd/LocationList)和手工补充的城市参考点。省市名称、拼音和中心点已合并整理、取整，供地图定位使用。目录可能遗漏区县或暂未反映区划变化。区县搜索未命中时可直接在高德框中输入六位编码。
- 主底图为 OpenStreetMap。当前视野内的瓦片全部失败时，会尝试 [OpenFreeMap](https://openfreemap.org/) 和 MapLibre GL JS。备用地图在隔离页面中渲染，只接收地图中心和缩放级别。没有 WebGL 或网络不可用时，会显示本地地名参考点和重试入口。图层菜单也支持手动切换。地区切换记录仅在本机保存最近六个地区编码。
- 地图显示按底图坐标系进行近似配准。转换组件采用 [wandergis/coordtransform](https://github.com/wandergis/coordtransform)，授权说明随 dist/coords.js 保留。坐标近似转换有误差，不能用于测量。

## 使用方式

- 双击 dist/index.html 即可操作示例和本地文件。数据管理提供 CSV 示例、在线查询、参考价编辑和源码下载。也可以直接打开项目中的 index.html。
- 接入高德推荐使用 Node.js 20 或更新版本，Windows 双击 start.cmd，其他系统运行 `node start.cjs`。按顺序输入 Web 服务 Key、Web 端 Key、Web 端安全密钥，输入不回显，回车可跳过。浏览器打开终端显示的本机地址。退出按 Ctrl+C。
- 通过环境变量运行可设置 AMAP_WEB_SERVICE_KEY、AMAP_JS_KEY、AMAP_JS_SECURITY_CODE 和可选 PORT，随后执行 `node server.cjs`。本地服务仅监听 127.0.0.1，默认端口 4178，禁止把这个开发代理直接暴露在公网。
- 在“数据管理”中选择“高德地图”。如需高德底图，先点“配置高德 Web 端底图”并加载。输入区县行政编码或城市名，例如 510108、成都市。可先仅查蜜雪冰城和正新鸡排以减少调用量，再选择全部品牌分析消费结构。查询按品牌逐页进行，每页 25 条，最多 8 页。关掉弹窗停止后续请求。返回的匹配数受检索排序、服务授权、配额及覆盖影响，达到上限会提示。无结果或出错时保留原数据。
- 浏览器直连高德的密码框仅供个人临时调试。Key 只发往对应高德服务，浏览器网络面板中可能可见。请勿在不受信任的网页中输入密钥。如果跨域、签名或白名单拦截，请检查控制台授权并使用本地代理。截图或日志中出现过的密钥建议轮换。上线由受控后端保存私钥并配置鉴权、限流及来源限制。不要提交密钥。
- 文件与查询结果仅保留在当前页面，刷新清空。导入后会加载在线底图，地图服务会收到相应范围的瓦片请求。

## 文件格式与导出

CSV 编码 UTF-8。可使用品牌、门店名称、经度、纬度、参考价等中文表头。name 和 brand 至少一项可匹配品牌。price 是可选的单杯价格，单位元，正数且不超过 1000，缺失或无效使用可编辑假设值。GeoJSON 读取 FeatureCollection 中的 Point，经度在前。单文件最多 15 MB、3 万行，经度跨度不超过 3 度，纬度跨度不超过 2 度。按同品牌、经纬度各保留 5 位小数去重，商场同坐标门店可能合并。高德结果先按 POI ID 去重。品牌名和别名在 dist/model.js 中配置。

```csv
brand,name,lng,lat,price,crs
蜜雪冰城,模拟数据A,104.070,30.650,7,WGS84
正新鸡排,模拟数据B,104.071,30.651,,WGS84
瑞幸咖啡,模拟数据C,104.072,30.650,13,WGS84
```

WGS84 适配 GPS、OpenStreetMap 和标准 GeoJSON，GCJ-02 适配高德。导入时请选择源坐标系。统计和导出使用原始坐标。导出当前筛选的摘要、候选商圈及门店 CSV，WGS84 数据也可导出 GeoJSON。分析他人数据前请确认使用与分发权限。

## 指标与复现

1. 全部统计使用同一组勾选品牌与框选范围。类别按钮只切换品牌清单，“全选”和“清空”仅作用于当前类别。默认模拟范围约 200.07 km²。高德和外部文件取样本外接矩形，四边各加 250 米。OSM 取查询矩形。框选会替换面积分母，缩放不会。外接矩形不等同于行政区面积。
2. 烟火气密度 = 所选蜜雪冰城与正新鸡排数量之和 / 分析面积（km²）。热力图使用高斯核，约 300 米带宽，屏幕限制 6 至 175 像素，在视野内相对归一化。跨地区比较请使用同样的覆盖范围、采样时点与数值口径。局部 500 米圆按完整圆面积计算，在数据边缘可能低估。
3. 候选中心在约 83 米格网内按输入顺序抽取。500 米内至少 5 家且有 2 个品牌。普通门店 1 分，蜜雪和正新各 2 分。按总分、品牌数依次降序，排除与已保留中心相距不足 1 千米的候选。输出为候选中心，不是法定边界或真实客流。距离使用城市尺度等距圆柱近似，矩形面积使用球面面积公式。
4. 茶咖均价 = 各家茶咖单杯参考价之和 / 茶咖样本数。价格带为低于 12 元、12 至不足 20 元、20 元及以上。消费图按约 650 米网格汇总，大小反映样本数。单店价优先，正新鸡排不计入。无样本返回空值。默认价未经市场调查，不考虑销量、折扣、租金或独立门店，不能推断居民收入、实际支出或销售额。
5. 运行 `node --test test.cjs`，测试包含合成点集、距离和面积、商圈去重、价格、导入和本机代理，使用模拟响应，不消耗高德配额。

## 二次开发与许可

dist 下的 HTML、CSS 和原生 JavaScript 可直接静态部署。model.js 负责统计，base.js 和 map.js 绘制地图，app.js 管理界面，data.js 管理数据交换。server.cjs 是可选的本地代理。在线版下载链接指向 GitHub 的 main 分支源码。

代码使用 MIT 许可。商标、外部地图与 POI 数据遵守各自条款。应用不附带真实高德数据。参考文档包括[高德地点搜索](https://lbs.amap.com/api/webservice/guide/api-advanced/newpoisearch)、[高德 JS API 安全密钥](https://lbs.amap.com/api/javascript-api-v2/guide/abc/jscode)、[OSM 署名与许可](https://www.openstreetmap.org/copyright)、[瓦片使用政策](https://operations.osmfoundation.org/policies/tiles/)和[Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API/Overpass_by_Example)。

