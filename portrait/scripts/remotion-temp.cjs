// Node 在 Remotion 建打包、帧缓存、浏览器配置之前先加载本文件。横竖两个工程相同。
// 每个进程用自己的临时子目录 run-<pid>-<时间>，退出时删掉，不碰同时在跑的其他渲染；崩溃留下的子目录下次启动时清掉。
// 临时目录默认在系统临时目录下的 remotion-tmp，可以用环境变量 REMOTION_TMP 换到空间大的盘（打包会复制整份 public）。
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const base = process.env.REMOTION_TMP || path.join(os.tmpdir(), 'remotion-tmp');
fs.mkdirSync(base, {recursive: true});
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
for (const name of fs.readdirSync(base)) {
  const m = /^run-(\d+)-(\d+)$/.exec(name);
  if (!m || alive(Number(m[1]))) continue;
  try { fs.rmSync(path.join(base, name), {recursive: true, force: true}); } catch {}
}
const directory = path.join(base, `run-${process.pid}-${Date.now()}`);
fs.mkdirSync(directory, {recursive: true});
for (const key of ['TEMP', 'TMP', 'TMPDIR']) process.env[key] = directory;
process.on('exit', () => { try { fs.rmSync(directory, {recursive: true, force: true}); } catch {} });
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, () => process.exit(130));
module.exports = {directory, base};
