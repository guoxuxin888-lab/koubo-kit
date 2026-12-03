// 横竖两个工程逐字节相同。先定临时目录（见 remotion-temp.cjs），再加载本工程的 Remotion CLI。
require('./remotion-temp.cjs');
const path=require('node:path');
// `--kit-qc` registers the hidden 60fps QC duplicates (REMOTION_KIT_QC=1); the flag is removed before the CLI parses argv.
const qcIndex=process.argv.indexOf('--kit-qc');
if(qcIndex!==-1){process.argv.splice(qcIndex,1);process.env.REMOTION_KIT_QC='1';}
// Load this project's CLI. Arguments stay unchanged and do not pass through a shell.
const metadata=require.resolve('@remotion/cli/package.json',{paths:[process.cwd()]});
require(path.join(path.dirname(metadata),'remotion-cli.js'));
