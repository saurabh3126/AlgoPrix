import { createJudge0 } from '../server/judge0.js';

const smoke = process.argv.includes('--smoke');
const cases = [
  { name: 'C++', match: /^C\+\+/, source: '#include <iostream>\nint main(){int a,b;std::cin>>a>>b;std::cout<<a+b<<"\\n";}' },
  { name: 'Java', match: /^Java\s*\(/, source: 'import java.util.Scanner; public class Main { public static void main(String[] args){Scanner s=new Scanner(System.in);System.out.println(s.nextInt()+s.nextInt());}}' },
  { name: 'Python', match: /^Python\s*\(/, source: 'a,b=map(int,input().split())\nprint(a+b)' },
  { name: 'JavaScript', match: /^JavaScript\s*\(/, source: "const fs=require('fs');const [a,b]=fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);console.log(a+b);" }
];

async function main() {
  if (!process.env.JUDGE0_URL) throw new Error('Set JUDGE0_URL and your provider credentials in .env first.');
  if (process.env.RAPIDAPI_KEY && !process.env.RAPIDAPI_HOST) throw new Error('RAPIDAPI_HOST is required with RAPIDAPI_KEY.');
  const judge = createJudge0();
  const languages = await judge.languages();
  let failed = false;
  for (const item of cases) {
    const language = languages.find(l => item.match.test(l.name));
    if (!language) { console.log(`${item.name}: not available on this service`); failed = true; continue; }
    console.log(`${item.name}: available`);
    if (!smoke) continue;
    // Four tiny fixed programs only; no user's code or MongoDB data is sent.
    const token = await judge.submit({ languageId: language.id, source: item.source, stdin: '5 7' });
    const deadline = Date.now() + 60000;
    let complete = false;
    while (Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 1500));
      const result = await judge.result(token);
      if (result.status.id <= 2) continue;
      complete = true;
      if (result.status.id === 3 && result.stdout.trim() === '12' && !result.stderr && (result.exitCode == null || result.exitCode === 0)) console.log(`${item.name}: PASS (5 + 7 = 12)`);
      else { failed = true; console.log(`${item.name}: FAIL (provider status ${result.status.id}); check runtime compatibility and limits.`); }
      break;
    }
    if (!complete) { failed = true; console.log(`${item.name}: result wait timed out; the submission may still exist upstream.`); }
  }
  if (failed) process.exitCode = 1;
  else console.log(smoke ? 'All four languages executed successfully.' : 'Compiler connection verified. Use npm run compiler:smoke to execute four test programs (uses provider quota).');
}
main().catch(error => {
  // Adapter messages are sanitized. Never print a provider response or URI.
  console.error(error.status ? error.message : 'Compiler setup check failed. Verify JUDGE0_URL and the credentials/host in .env.');
  process.exitCode = 1;
});
