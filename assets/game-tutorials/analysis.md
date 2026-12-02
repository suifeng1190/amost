# 开源游戏拆解与 REA 证据

核对日期：2026-12-02。资源包与逐文件散列见各 ZIP 的 SOURCE-MANIFEST.json。

## 分析范围

完整源代码：Godot 官方 2D/3D Platformer 与 Brackeys First Game，使用普通源文件、场景和资源分析。它们已经开源，不需要把反编译当作读取源码。

已发布构建：从 Godot 官方演示站下载 2D/3D Platformer 的 index.html 和 index.js，实际调用 REA 的 analyze_javascript_application。未运行下载脚本，未下载/反编译 WASM 与 PCK，未据此声称取得游戏全部运行行为。

REA Evidence：ev_905273f55c0b0074713216565994c36c0e9a1d3f9da9d1abae18bdf77000da8c。
4个相关文件、2个JavaScript解析文件、0个解析失败；只覆盖浏览器启动层。语义别名和节点保留达到工具预算，HTML内联脚本未分析，动态图和WASM内部逻辑不在本证据范围。详细限制、构建散列见 rea-summary.json。原始完整Evidence保存在本地REA缓存，未把包含本机绝对路径的75MB分析缓存发布到网站。

## Brackeys 2D：从小工程读起

快照388257461dbd07b1e5020270c72fca48b30c493d。First Game/scenes/player.tscn绑定scripts/player.gd；脚本只在is_on_floor条件下起跳，Input.get_axis决定左右，AnimatedSprite2D根据地面和速度选idle/run/jump。coin、slime、killzone、game_manager各自独立。先读角色，再读交互，再读总场景。教程新增土狼时间，不冒充上游已有功能。源码/素材以仓库Unlicense和README为据。

## Godot 2D：加速、二段跳与分离职责

快照281a99f02178db944bcddef39aa694e3bfbe354a。入口game_singleplayer.tscn，关卡level/level.tscn；player/player.gd中WALK_SPEED与ACCELERATION_SPEED分开，松开跳跃削减上升速度，try_jump区分地面与二段跳。get_new_animation只选择动画，不负责伤害。player/gun.gd处理射击，level/coin.gd通过coin_collected信号传递拾取。素材ZIP不含README单独提及的音乐。

## Godot 3D：运动与镜头分开分析

同一快照的3d/platformer。game.tscn装关卡，stage/stage.tscn是地形；player.gd从Camera3D全局basis计算平面方向，有独立加速、减速和动画树。follow_camera.gd用中心/左右射线检查遮挡，排除角色RID后决定拉近或转向。coin.gd用taken防重复拾取。本站最小示例使用SpringArm，是教学替代实现，不声称等同上游镜头算法。

## 商业案例与未知项

《死亡细胞》采用开发者公开文章作为方法出处，不提取或再分发其模型、像素帧、音乐。Blender练习与世界树工程是本站教学方案。
《Celeste》参考开发者GDC的关卡设计讲解；《Fortnite》参考Epic的Motion Matching讲解与文档，不把演讲当完整开源工程。
Saltine.games在本次环境无法DNS解析，未核实1.4MB或渲染流程，不能给出其真实实现结论。
