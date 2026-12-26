# RubyAnnotation

`<RubyAnnotation :segments="[{text: '今日', reading: 'きょう'}, {text: 'は'}]" lang="ja" annotation-lang="ja" />` 以原生 `ruby` 显示读音。没有读音的分段按普通文本显示。

`annotationRatio` 控制读音字号，默认取正文字号的 0.55 倍。`:has-readings="false"` 仅显示正文，`segmentsToText(segments)` 返回相同的字符串。
