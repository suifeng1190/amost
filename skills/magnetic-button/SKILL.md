---
name: magnetic-button
description: 实现鼠标靠近时吸附跟随、离开后弹性归位的磁吸按钮。适用于网页 Start、CTA、导航或下载按钮，支持原生 JS、React 和 Vue，包含可直接复用的 JS/CSS，兼容键盘、触屏和减少动态效果偏好。
---

# 磁吸跟随按钮

为现有按钮增加“靠近吸附、离开回弹”。保留按钮原有文本、点击行为、焦点和布局。

## 集成

复制本技能的 `assets/magnetic-button.js` 和 `assets/magnetic-button.css` 到项目合适的 JS/CSS 目录。无第三方运行依赖。

```js
import {attachMagneticButton} from './magnetic-button.js';
import './magnetic-button.css';
const cleanup=attachMagneticButton(document.querySelector('#start'),{
  radius:105, strength:0.32, maxTravel:25, spring:180, damping:18
});
// 页面或组件卸载时调用 cleanup()。
```

React 在 useEffect 中绑定并返回 cleanup；Vue 在 onMounted 绑定、onBeforeUnmount 清理。对象必须是实际 button 或有明确交互语义的链接。先检查项目现有动画库与 CSS，避免重复绑定。

## 参数与表现

- radius：距离按钮原位置边缘的吸附范围，默认 90px。
- strength：指针偏移的跟随比例，默认 0.28。
- maxTravel：最大平移距离，默认 24px，避免按钮追着鼠标逃跑。
- spring / damping：弹簧和阻尼，默认 180 / 18；离开后以速度连续的弹簧回归原地。

使用固定的 magnetic-anchor 测量未移动的按钮边界，不能用跟随中的按钮边界反复计算，否则容易抖动。使用 CSS translate，不覆盖已有 transform、hover 和点击变换。靠近范围外、指针离开窗口、失焦和取消交互时都回归原点。

## 验证

检查四个方向靠近的跟随方向与距离、离开后的最终原点、快速进出是否平滑、原点击事件与键盘 Enter/Space 是否可用。触屏、粗指针和 prefers-reduced-motion 下保持普通按钮。只在运动中运行 requestAnimationFrame，组件卸载时取消帧与监听。

示例来源：TMY Skill Orbit 的 Start 按钮。该技能只负责按钮交互，不改变整页光标或要求特定配色与外形。
