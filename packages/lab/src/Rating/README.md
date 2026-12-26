# Rating

`<Rating v-model:value="score" label="推荐程度" is-clearable />` 控制整数评分。`max` 默认为 5。方向键切换分数，重复点击所选项可清空为 `null`。`getStarLabel(star, max)` 可替换读屏标签。

传入 `is-read-only` 时可以显示小数。禁用状态 `is-disabled` 保留分数并阻止修改。`size` 可取 `sm`、`md` 或 `lg`。
