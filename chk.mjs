import { ESLint } from "eslint";
const e = new ESLint({ overrideConfigFile: "eslint.config.js", overrideConfig: [{ rules: { complexity: ["warn", 20], "max-lines": ["warn", { max: 600, skipBlankLines: true, skipComments: true }] } }] });
const res = await e.lintFiles(["."]);
for (const r of res) for (const m of r.messages) if (m.severity===1 && /BICloser/.test(r.filePath)) console.log(r.filePath.split("pr1537/")[1], m.line, m.ruleId, m.message.slice(0,60));
console.log("fim");
