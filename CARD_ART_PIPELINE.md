# 卡面生图流程

当前阵容为 48 位三国武将。每位武将规划四套独立立绘，不使用同图滤镜伪装。

## 文件命名

- 凡卡：`{id}.webp`
- 极品卡：`{id}-excellent.webp`
- 仙品卡：`{id}-immortal.webp`
- 神卡：`{id}-god.webp`

生成提示词中的形象会随等级增加：

- 凡卡：叙事性基础立绘，背景与甲胄相对克制
- 极品卡：更精细的甲胄、武器与战场背景
- 仙品卡：仙化甲胄、金 Jade 云纹法阵、光晕与飘带
- 神卡：神格化形态、巨大金轮、龙凤粒子、金红冲击波、最高风格化

## 当前进度

- 基础立绘：48 / 48
- 神卡形态：48 / 48
- 仙品形态：48 / 48
- 极品形态：48 / 48

所有 48 位角色的四档立绘均已完成并压缩为移动端 WebP。

## 重新生成

```powershell
$env:OPENAI_API_KEY = "你的 API Key"
$env:OPENAI_BASE_URL = "https://api.dreamaitoken.cloud/v1"
python "C:\Users\Administrator\.codex\skills\.system\imagegen\scripts\image_gen.py" generate-batch `
  --input "assets/cards/prompts.jsonl" `
  --out-dir "assets/cards" `
  --concurrency 3
```

四档提示词已经拆分为 `tmp/imagegen/tier-god.jsonl`、`tier-immortal.jsonl` 和 `tier-excellent.jsonl`。
