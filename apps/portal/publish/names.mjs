// API identifiers stay in English. These are their display labels and search aliases.
const names = `
Alert Dialog|确认对话框
App Shell|应用框架
Aspect Ratio|宽高比
Avatar|头像
Avatar Group|头像组
Avatar Group Overflow|折叠头像
Avatar Status Dot|头像状态点
Badge|徽标
Banner|横幅
Base Typeahead|基础自动补全
Blockquote|引用块
Bottom Sheet|底部面板
Bottom Sheet Switcher|底部面板切换器
Breadcrumb Item|面包屑项
Breadcrumbs|面包屑
Button|按钮
Button Group|按钮组
Calendar|日历
Card|卡片
Carousel|轮播
Center|居中容器
Chat|聊天
Chat Composer|消息输入区
Chat Composer Drawer|消息输入抽屉
Chat Composer Input|消息输入框
Chat Composer Token Element|消息标签元素
Chat Dictation Button|语音输入按钮
Chat Layout|聊天布局
Chat Layout Scroll Button|聊天滚动按钮
Chat Message|聊天消息
Chat Message Bubble|消息气泡
Chat Message List|消息列表
Chat Message Metadata|消息详情
Chat Send Button|发送按钮
Chat System Message|系统消息
Chat Tokenized Text|带标签的消息文本
Chat Tool Calls|工具调用
Checkbox|复选框
Checkbox Indicator|复选标记
Checkbox Input|复选框输入
Checkbox List|复选列表
Checkbox List Item|复选列表项
Check Indicator|勾选标记
Citation|引用来源
Clickable Card|可点击卡片
Code|代码
Code Block|代码块
Code Diff|代码对比
Collapsible|折叠面板
Collapsible Group|折叠面板组
Command Palette|命令面板
Command Palette Empty|命令面板空状态
Command Palette Footer|命令面板页脚
Command Palette Group|命令分组
Command Palette Input|命令输入框
Command Palette Item|命令项
Command Palette List|命令列表
Comment Pin|评论标记
Complex Selector|复合选择器
Context Menu|上下文菜单
Context Menu Item|上下文菜单项
Date Input|日期输入框
Date Range Input|日期范围输入框
Date Time Input|日期时间输入框
Dialog|对话框
Dialog Header|对话框标题栏
Divider|分隔线
Drawer|抽屉
Drawer Header|抽屉标题栏
Dropdown Menu|下拉菜单
Dropdown Menu Checkbox Item|下拉菜单复选项
Dropdown Menu Divider|下拉菜单分隔线
Dropdown Menu Group|下拉菜单分组
Dropdown Menu Item|下拉菜单项
Dropdown Menu Radio Group|下拉菜单单选组
Dropdown Menu Radio Item|下拉菜单单选项
Dropdown Menu Submenu|下拉子菜单
Empty State|空状态
Field|表单字段
Field Label|字段标签
Field Status|字段状态
File Input|文件选择框
Form Layout|表单布局
Grid|网格
Grid Span|网格跨度
Heading|标题
Hover Card|悬浮卡片
H Stack|水平堆叠
Icon|图标
Icon Button|图标按钮
Indicator|指示器
Info Tip|信息提示
Input Clear Button|输入清除按钮
Input Group|输入框组
Input Group Text|输入框附加文本
Internationalization Provider|国际化配置
Item|列表项
Kbd|键帽
Layer Depth Provider|浮层深度配置
Layer Provider|浮层配置
Layout|布局
Layout Content|布局内容
Layout Footer|布局页脚
Layout Header|布局页头
Layout Panel|布局面板
Lightbox|大图浏览
Link|链接
Link Provider|链接配置
List|列表
List Input|列表输入框
List Item|列表项
Markdown|Markdown
Markdown Plugin Node Renderer|Markdown 节点渲染器
Media Theme|媒体主题
Metadata List|元数据列表
Metadata List Item|元数据项
Mobile Nav|移动导航
Mobile Nav Toggle|移动导航开关
More Menu|更多菜单
Multi Selector|多选框
Nav Heading Menu|导航标题菜单
Nav Heading Menu Item|导航标题菜单项
Nav Icon|导航图标
Number Input|数字输入框
Outline|大纲
Overflow List|溢出列表
Overlay|遮罩层
Pagination|分页
Popover|弹出层
Power Search|高级搜索
PowerSearch Filter Editor|筛选条件编辑器
PowerSearch Token|搜索标签
Progress Bar|进度条
Radio|单选框
Radio Indicator|单选标记
Radio List|单选列表
Radio List Item|单选列表项
Resize Handle|尺寸调节柄
Scrollable Area|滚动区域
Section|内容分区
Segmented Control|分段控件
Segmented Control Item|分段选项
Selectable Card|可选卡片
Selectable Card Group|可选卡片组
Selector|选择器
Selector Option|选择器选项
Side Nav|侧边导航
Side Nav Collapse Button|侧栏折叠按钮
Side Nav Heading|侧栏标题
Side Nav Item|侧栏导航项
Side Nav Section|侧栏分区
Skeleton|骨架屏
Slider|滑块
Spinner|加载指示器
Stack|堆叠布局
Stack Item|堆叠项
Status Dot|状态点
Step|步骤
Stepper|步骤条
Switch|开关
Syntax Theme|语法高亮主题
Tab|标签页
Table|表格
Table Body|表格主体
Table Cell|单元格
Table Footer|表格页脚
Table Header|表头
Table Header Cell|表头单元格
Table Row|表格行
Table Selection Toolbar|表格选择工具栏
Tab List|标签页列表
Tab Menu|标签页菜单
Text|文本
Text Area|多行文本框
Text Input|文本输入框
Theme|主题
Thumbnail|缩略图
Time Input|时间输入框
Timer|计时器
Timestamp|时间戳
Toast|轻提示
Toggle Button|切换按钮
Toggle Button Group|切换按钮组
Token|标签
Tokenizer|标签输入框
Toolbar|工具栏
Tooltip|工具提示
Top Nav|顶部导航
Top Nav Heading|顶部导航标题
Top Nav Item|顶部导航项
Top Nav Mega Menu|大型导航菜单
Top Nav Mega Menu Featured Card|导航推荐卡片
Top Nav Mega Menu Item|大型导航菜单项
Top Nav Menu|顶部导航菜单
Transfer List|穿梭列表
Transfer List Selector|穿梭选择器
Tree List|树形列表
Typeahead|自动补全
Typeahead Item|自动补全选项
VisuallyHidden|视觉隐藏
V Stack|垂直堆叠
Rich Text Editor|富文本编辑器
Rich Text Editor Auto-Link Plugin|自动链接插件
Rich Text Editor Link Popover Plugin|链接弹层插件
Rich Text Editor Selection Toolbar|选区工具栏
Rich Text Editor Table Plugin|表格插件
Rich Text Editor Toolbar|编辑器工具栏
Rich Text View|富文本视图
`
export default Object.fromEntries(
  names
    .trim()
    .split('\n')
    .map((row) => row.split('|'))
)
