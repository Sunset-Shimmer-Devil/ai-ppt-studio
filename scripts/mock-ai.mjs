// Minimal OpenAI-compatible mock used by the test suite to exercise the real AI path.
import http from 'node:http';

const deck = {
  title: '被模型重新讲述的课堂',
  subtitle: '一次来自 OpenAI 兼容接口的生成测试',
  slides: [
    { layout: 'cover', kicker: '工作汇报 · 2026', title: '课堂，正在被重新定义', subtitle: '给高校教师的一份观察与行动建议。', note: '开场用一句提问抓住听众。' },
    { layout: 'agenda', kicker: '目录 / AGENDA', title: '今天讲清三件事', bullets: ['正在发生的变化', '课堂里的新方法', '下一步怎么做'], note: '快速交代结构。' },
    { layout: 'section', kicker: '01 / 背景', title: '为什么是现在', subtitle: '变化不是未来，它已经在教室里发生。', note: '进入第一部分。' },
    { layout: 'bullets', kicker: 'CONTEXT / 现状', title: '三个正在发生的变化', bullets: ['学生获取信息的方式已经彻底改变', '教师的角色从讲授者转向设计者', '评价标准从记住答案转向解决问题'], note: '逐条讲，放慢速度。' },
    { layout: 'stats', kicker: 'SIGNALS / 信号', title: '三个信号，指向同一个方向', metrics: [{ value: '3', label: '个结构性变化', note: '环境 / 角色 / 标准' }, { value: '1', label: '个核心变量', note: '教师的设计能力' }, { value: '0', label: '条可以照搬的路径', note: '每门课都不同' }], note: '数字不用念，指出共同指向。' },
    { layout: 'quote', kicker: 'A THOUGHT', title: '好的课堂，不是把答案讲完，而是让学生开始提问。', quoteBy: '— 本次分享的核心主张', note: '停两秒。' },
    { layout: 'section', kicker: '02 / 方法', title: '课堂可以怎么变', subtitle: '从一页教案、一个环节开始。', note: '进入方法部分。' },
    { layout: 'twoColumn', kicker: 'METHOD / 方法', title: '把课堂设计成一次探索', subtitle: '老师少讲一点，学生多想一步。', bullets: ['用真实问题替代标准答案', '把大任务拆成可讨论的小问题', '让反馈发生在学习过程中'], note: '强调可操作性。' },
    { layout: 'timeline', kicker: 'ROADMAP / 路线图', title: '一个学期的三次迭代', milestones: [{ when: '第 1 个月', title: '改一个环节', text: '选一节课做实验' }, { when: '第 2 个月', title: '收集反馈', text: '看学生的真实反应' }, { when: '第 3 个月', title: '形成方法', text: '沉淀成可复用模板' }], note: '不要一次改太多。' },
    { layout: 'closing', kicker: 'THANK YOU', title: '从下一节课开始', subtitle: '选一个最小的改变，先做起来。', bullets: ['欢迎会后交流'], note: '收束到行动。' },
  ],
};

const server = http.createServer(async (req, res) => {
  const url = req.url || '';
  if (url.includes('/models')) {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ data: [{ id: 'mock-deck' }] }));
    return;
  }
  if (url.includes('/chat/completions')) {
    let body = '';
    for await (const chunk of req) body += chunk;
    const parsed = JSON.parse(body || '{}');
    const isAssist = JSON.stringify(parsed.messages || []).includes('执行任务');
    const content = isAssist
      ? JSON.stringify({ title: '被模型润色过的标题', bullets: ['模型改写后的第一条要点', '第二条更具体的支撑', '第三条行动建议'] })
      : JSON.stringify(deck);
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content } }] }));
    return;
  }
  res.writeHead(404).end();
});
server.listen(8899, '127.0.0.1', () => console.log('mock ai on 8899'));
