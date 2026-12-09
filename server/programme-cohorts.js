import { dsaProblems } from './dsa-catalog.js';
import { basicCohort } from './basic-cohort.js';
const plans = {
 intermediate: [
 ['Array and string patterns',['Arrays','Strings','Matrices','Hashing']],
 ['Search and ordered processing',['Sorting','Two pointers','Prefix sums','Sliding window','Binary search']],
 ['Linear structures',['Linked lists','Stacks','Queues and deques']],
 ['Recursive and greedy thinking',['Recursion and backtracking','Greedy algorithms','Intervals and sweep line']],
 ['Trees and priority queues',['Binary trees','Binary search trees','Heaps and priority queues']],
 ['Graph and DP foundations',['Graph traversal','Dynamic programming foundations']]],
 advanced: [
 ['Tree and trie techniques',['Tree techniques','Tries']],
 ['Shortest paths and dependency graphs',['Shortest paths','Directed graphs and ordering']],
 ['Connectivity and spanning trees',['Disjoint sets and spanning trees']],
 ['Knapsack and state transitions',['Knapsack and subset DP','Subsequence and state DP']],
 ['String and interval DP',['String dynamic programming','Interval dynamic programming']],
 ['Range query techniques',['Range queries and segment trees']]],
 expert: [
 ['Graph cuts, matching and flow',['Graph cuts, matching and flow']],
 ['Compressed and digit states',['Bitmask and digit DP']],
 ['Advanced string processing',['Advanced string algorithms']],
 ['Advanced data structures',['Advanced data structures']],
 ['Geometry and algebra',['Computational geometry','Combinatorics and algebra']],
 ['Game theory and number techniques',['Game theory','Number theory','Bit manipulation']]]
};
const activity = (id,title,prompt,review) => ({id,title,prompt,review,type:'Practice & self-assessment'});
const communication = {
 intermediate: [
 ['Explain a tradeoff','Compare a hash-map lookup with binary search in a three-minute explanation. Include preprocessing and memory costs.','State the input assumptions, compare both approaches fairly and support complexity claims.'],
 ['Clarify requirements','A teammate asks for a fast search feature. Write five questions clarifying data, matching rules, scale, latency and failure behaviour.','Questions should expose missing requirements without assuming the solution.'],
 ['Lead a discussion','Run a ten-minute peer discussion about recursion versus iteration. Solo alternative: write both viewpoints and a conclusion.','Summarise tradeoffs, invite another viewpoint and distinguish consensus from open questions.'],
 ['Present an optimisation','Present a brute-force solution and an improved version for one question in this programme.','Use a concrete example, explain the invariant and compare complexity accurately.']
 ],
 advanced: [
 ['Defend an architecture','Present a five-minute design for a notification service and explain two alternatives you rejected.','Ground choices in requirements; discuss failure modes and operational costs.'],
 ['Explain an incident','Prepare a technical incident update covering impact, evidence, mitigation and next steps.','Distinguish confirmed facts from hypotheses and assign clear follow-up actions.'],
 ['Challenge an assumption','Role-play a discussion where a colleague proposes caching everything. Ask questions and suggest a bounded alternative.','Remain respectful; cover invalidation, stale data and memory limits.'],
 ['Technical interview walkthrough','Explain a graph solution aloud, including an initially incorrect approach and how you corrected it.','Show reasoning, test counterexamples and justify correctness rather than only naming an algorithm.']
 ],
 expert: [
 ['Architecture review','Lead a review of a payment workflow with retries. Prepare three likely objections and responses.','Discuss invariants, duplicate handling and recovery without claiming impossible guarantees.'],
 ['Explain a complex proof','Give a five-minute explanation of a correctness argument for a flow or DP problem.','Define the state or invariant, explain preservation and connect termination to the result.'],
 ['Contest retrospective','Review three attempted problems: what consumed time, what failed and what to change next time.','Use specific evidence and measurable practice actions instead of blaming difficulty.'],
 ['Communicate design risk','Write a one-page recommendation comparing two designs with different reliability and delivery-time tradeoffs.','Make assumptions, risks, recommendation and conditions for revisiting it explicit.']
 ]
};
const designs = {
 advanced: [
 ['URL shortener','Design a URL shortener for 10 million stored links and 1000 redirects/second. Define APIs, key generation, storage and cache behaviour.','Discuss collisions, expiry, abuse limits, cache misses and read/write tradeoffs.'],
 ['Notification service','Design email and push notifications for 100000 users. Include preferences, retry handling and delivery status.','Separate acceptance from delivery; address duplicates, provider outages and backoff.'],
 ['Activity feed','Design a chronological follower feed. Compare fan-out on write and fan-out on read for highly followed accounts.','Define pagination, privacy changes, ordering and the consequences of delayed updates.'],
 ['File upload service','Design resumable uploads of files up to 2 GB with private downloads.','Cover access control, chunk integrity, abandoned uploads and metadata consistency.'],
 ['Rate limiter','Design per-account request limiting across multiple application instances.','Define the algorithm, shared state, expiry, race handling and outage policy.'],
 ['Learning platform','Design progress tracking and question bookmarking for one million learners.','Specify data ownership, idempotent updates, indexes and backup/recovery requirements.']
 ],
 expert: [
 ['Parking lot model','Model a parking lot with multiple floors, vehicle types, pricing policies and entry/exit gates. Provide interfaces and a state diagram.','Protect capacity invariants; separate pricing policy from allocation and handle concurrent entry.'],
 ['Order lifecycle','Model an order with inventory reservation, payment, cancellation and refund states. Define valid transitions and retries.','Prevent invalid transitions and double refunds; explain idempotency boundaries.'],
 ['Scheduler design','Design classes and interfaces for a task scheduler with priorities, cancellation and retries.','Define ownership, task states, clock abstraction, retry limits and test seams.'],
 ['Extensible cache','Design a bounded cache supporting interchangeable eviction policies.','Separate storage and policy; specify thread safety, expiry and observable behaviour.'],
 ['Booking system','Model seat reservations with expiring holds and confirmed bookings.','Prevent double booking, define atomic transitions and handle expiry races.'],
 ['Code execution workflow','Design interfaces for sandbox job submission, polling, cancellation and result storage.','Keep execution isolated; specify timeouts, quotas, ownership and ambiguous submission recovery.']
 ]
};
export const programmeCohorts = { 'basic-dsa': basicCohort };
for(const [level,groups] of Object.entries(plans)) {
 const modules=groups.map(([title,topics],index)=>{
  const sections=topics.map((topic,i)=>({id:`${level}-${index}-${i}`,title:topic,problemIds:dsaProblems.filter(p=>p.topic===topic).map(p=>p.id)}));
  const problemIds=sections.flatMap(s=>s.problemIds);
  return {id:`${level}-unit-${index+1}`,title:`Unit ${index+1} · ${title}`,sections,problemIds,assignmentIds:sections.flatMap(s=>s.problemIds.slice(-2)),outcome:`Apply ${title.toLowerCase()} and justify correctness and complexity.`,assessment:'Attempt the assigned questions before opening hints. Record your reasoning, test boundary cases, explain correctness and compare time and space costs. Self-review only; no automatic score is awarded.'};
 });
 programmeCohorts[level]={id:level,title:level[0].toUpperCase()+level.slice(1),description:'Unit-wise practice with original question briefs and self-review activities.',modules,eligibility:'Open preview. College/year assignment is not configured.',softSkills:communication[level].map(([title,prompt,review],i)=>({id:`${level}-soft-${i+1}`,title:`Unit ${i+1} · ${title}`,outcome:'Practise clear, evidence-based technical communication.',activities:[activity(`${level}-soft-task-${i+1}`,title,prompt,review)]})),systemDesign:(designs[level]||[]).map(([title,prompt,review],i)=>activity(`${level}-design-${i+1}`,title,prompt,review))};
}
// Intermediate programme strands from the programme specification.
const intermediate = programmeCohorts.intermediate;
const strandRows = [
 ['Intermediate Problem Solving',
 ['Break down a specification','Choose a question from Unit 1. Rewrite its inputs, output, constraints and ambiguous cases before proposing an algorithm.','Include empty input, duplicates and numeric bounds; do not silently change the requirements.'],
 ['Trace before coding','Choose a tree or graph question from Unit 5 or 6. Trace your state on a small example and on a disconnected or empty case where permitted.','Explain what every state variable means and why each update is valid.'],
 ['Prove your approach','Choose a search question from Unit 2 and give its invariant, termination argument and result justification.','Check boundary indices and show that discarded candidates cannot contain the answer.']],
 ['Pattern Recognition & Application',
 ['Window or prefix sum?','Choose one sliding-window and one prefix-sum question from Unit 2. Explain which input properties make each pattern useful.','Discuss negative numbers, fixed versus variable window sizes and preprocessing costs.'],
 ['Stack or queue?','Compare two Unit 3 questions that require different processing orders. Trace the same small input with both structures.','Explain why LIFO or FIFO preserves the needed invariant.'],
 ['Recognise a DP state','Choose a Unit 6 DP question. Define the state, base cases, recurrence and evaluation order before reading its hint.','Verify dependency order and explain why the state contains enough information.']],
 ['Independent Coding Practice',
 ['Independent unit assignment','Select two assigned questions in your current unit. Attempt each for 25 minutes without hints and record your reasoning and test cases.','After attempting, compare with the solution direction and describe the gap. Timing is self-managed.'],
 ['Build adversarial tests','For a solved question, prepare five cases targeting a likely bug, including a boundary case and a worst-case input shape.','Give an expected result or invariant for every test, not merely an input.'],
 ['Review and reattempt','Reattempt a previously missed question after two days without consulting your previous draft.','Explain the correction from memory and record any remaining uncertainty.']],
 ['Optimisation Techniques',
 ['Baseline versus improved','Choose a hashing question in Unit 1. Describe a nested-loop baseline and a hash-based alternative.','Compare expected time, extra space and duplicate handling; mention hashing assumptions.'],
 ['Avoid repeated work','Choose a range-query problem from Unit 2. Count the work for scanning each query versus preprocessing once.','Express costs using both n and q and identify when preprocessing is worthwhile.'],
 ['Reduce DP memory','Choose a Unit 6 DP question and inspect whether only previous states are needed.','Specify update order and show a case where overwriting too early would break correctness.']],
 ['Introduction to Competitive Programming',
 ['Read constraints first','Choose three questions across Units 1, 2 and 6. Estimate whether a quadratic solution fits their maximum sizes before coding.','Count approximate operations and explain why time limits and language overhead still matter.'],
 ['Self-timed mini contest','Pick one unattempted question each from Units 1, 2 and 6. Use 60 minutes: 5 to read, 45 to solve and 10 to test. Skip and return if blocked.','Record attempts, test evidence and time spent. This is a practice plan, not a hosted or automatically scored contest.'],
 ['Contest debugging and upsolving','Take one incomplete mini-contest problem. Write a minimal counterexample, repair the reasoning and explain the final algorithm.','Classify the failure as interpretation, algorithm, implementation or time management and set one improvement action.']]
];
intermediate.trainingAreas = strandRows.map(([title,...tasks],i)=>({id:`intermediate-strand-${i+1}`,title,activities:tasks.map(([name,prompt,review],j)=>activity(`intermediate-strand-${i+1}-${j+1}`,name,prompt,review))}));
const softRows = [
 ['Effective Communication',
 ['Clarify a coding request','A teammate requests a fast search feature. Write five questions covering input, matching, scale, latency and failure behaviour.','Ask specific questions without assuming the implementation.'],
 ['Give a concise update','Write a 100-word update on an unfinished coding task: progress, blocker, next step and help needed.','Separate facts from estimates and make the requested help actionable.'],
 ['Listen and paraphrase','Ask a peer to explain a solution, then summarise it and confirm your understanding. Solo alternative: summarise a written solution.','Preserve the original meaning and identify one unresolved question.']],
 ['Structured Speaking',
 ['Use point-reason-example-summary','Give a two-minute answer to why testing edge cases matters using a point, reason, example and summary.','Check logical order and whether the example supports the claim.'],
 ['Explain a tradeoff','Compare binary search with hash lookup in three minutes, covering preprocessing and memory.','State assumptions, give both sides and conclude for a specific use case.'],
 ['Answer a follow-up','Prepare a 90-second answer to: why did you choose this algorithm? Follow with a 30-second answer on its limitations.','Answer the question first and distinguish constraints from preferences.']],
 ['Technical Explanation',
 ['Explain an invariant','Explain the invariant of a two-pointer solution using a diagram or a small traced example.','Define both pointers, justify each movement and explain termination.'],
 ['Explain complexity','Choose a nested-loop solution where an inner pointer only moves forward. Explain the total operations.','Count movements over the entire run rather than multiplying loop nesting blindly.'],
 ['Explain a bug fix','Describe a failing test, root cause and fix in a three-minute walkthrough.','Demonstrate why the fix addresses the cause and name a regression test.']],
 ['Presentations & Group Discussions',
 ['Present an optimisation','Prepare four slides showing a problem, baseline, improved approach and test evidence. Present in four minutes.','Keep one main idea per slide and support performance claims with analysis.'],
 ['Discuss recursion versus iteration','Hold a ten-minute peer discussion. Solo alternative: write both viewpoints and a fair synthesis.','Invite contributions, compare tradeoffs and distinguish agreement from unresolved issues.'],
 ['Summarise and respond','After a solution presentation, answer three audience questions and give a one-minute closing summary. Solo alternative: prepare the questions yourself.','Respond directly, acknowledge uncertainty and restate the key decision and its reason.']]
];
intermediate.softSkills = softRows.map(([title,...tasks],i)=>({id:`intermediate-soft-${i+1}`,title:`Unit ${i+1} · ${title}`,outcome:`Practise ${title.toLowerCase()} through structured activities and self-review.`,activities:tasks.map(([name,prompt,review],j)=>activity(`intermediate-soft-${i+1}-${j+1}`,name,prompt,review))}));
const advanced = programmeCohorts.advanced;
const advancedTraining = [
 ['Advanced Problem Solving',
 ['Model before choosing an algorithm','Choose a shortest-path question in Unit 2. Define the graph, edge meaning and assumptions before choosing an algorithm.','Check weight restrictions, unreachable vertices and whether your model preserves the original objective.'],
 ['Construct a counterexample','Choose a Unit 4 DP question. Propose a tempting greedy rule, then construct a small counterexample and explain the missing state.','Show the greedy result and a better valid result; connect the failure to the DP state.'],
 ['Prove a decomposition','Choose a tree-technique question in Unit 1. Explain how subproblem answers combine and which information must cross a subtree boundary.','State the invariant and account for paths or values that cross between subtrees.']],
 ['Competitive Programming Training',
 ['Constraint-driven selection','Choose one problem from Units 2, 4 and 6. Estimate memory and operation counts for two candidate approaches to each.','Use maximum constraints, discuss numeric range and justify eliminating an approach.'],
 ['Build a contest checklist','Create a checklist for indexing, integer overflow, recursion depth, input bounds and clearing state between test cases. Apply it to one solution.','Include a concrete failure example for every checklist item.'],
 ['Upsolve an unfamiliar problem','Attempt a previously unseen programme question for 35 minutes, then read only its hint if blocked. Write an explanation the next day without notes.','Record what prevented progress and distinguish new technique learning from implementation errors.']],
 ['Complex Coding Challenges',
 ['Reconstruct a DP answer','Choose a DP question that asks only for an optimum. Extend your design to reconstruct one valid optimum and describe tie handling.','Track predecessor choices, show a reconstruction trace and account for added memory.'],
 ['Stress a range-query solution','Choose a Unit 6 question. Design a slow reference algorithm and small random or exhaustive test inputs for comparison.','Explain how to compare results, reproduce a failing case and shrink it. Execution is optional while the compiler is paused.'],
 ['Handle graph edge cases','For a graph question, prepare cases involving disconnected components, repeated edges or negative weights where the statement permits them.','Separate valid stress cases from inputs excluded by the specification and give expected results.']],
 ['Timed Coding Contests',
 ['Ninety-minute practice round','Choose one unattempted question each from Units 1, 2 and 4. Budget 10 minutes for reading, 65 for solving and 15 for testing.','Record time per question, evidence of correctness and skipped work. Timing is self-managed; no hosted judge or score is provided.'],
 ['Two-hour mixed round','Select one question each from Units 3, 5 and 6. Plan an order before starting a two-hour independent attempt.','Explain the ordering decision, when you switched tasks and how much testing time remained.'],
 ['Contest retrospective','Review a practice round and classify each failure as modelling, algorithm, coding, testing or time allocation.','Choose one measurable improvement and schedule a fresh attempt rather than only reading solutions.']],
 ['Advanced Techniques & Optimisation',
 ['Optimise a DP transition','Choose a Unit 4 or 5 DP problem. Count states and transitions separately and investigate redundant computations.','Propose a valid improvement or explain why a tempting shortcut fails; do not claim an unproved complexity reduction.'],
 ['Analyse preprocessing tradeoffs','Compare a simple range-query approach with the structure required by a Unit 6 question.','Include build time, update time, query time and memory under the actual operation mix.'],
 ['Audit numeric and memory limits','Choose a graph or DP solution and estimate peak storage and the largest intermediate arithmetic value.','Include adjacency storage, recursion or queue space and a suitable integer representation.']]
];
advanced.trainingAreas=advancedTraining.map(([title,...tasks],i)=>({id:`advanced-strand-${i+1}`,title,activities:tasks.map(([name,prompt,review],j)=>activity(`advanced-strand-${i+1}-${j+1}`,name,prompt,review))}));
const advancedSoft = [
 ['Advanced Communication',
 ['Communicate an incident','Write a 150-word incident update with user impact, known facts, uncertainties, mitigation and next update time.','Separate evidence from hypotheses and avoid promising a recovery time without support.'],
 ['Recommend a tradeoff','Write a one-page recommendation comparing a simple deployment with a more resilient architecture.','Explain requirements, costs, risks and what evidence would change your recommendation.'],
 ['Resolve a technical disagreement','Role-play disagreement about caching. Summarise both positions and propose a small experiment.','Address the idea respectfully and define what result would support each position.']],
 ['Technical Presentations',
 ['Present a design','Create a six-slide outline for the notification-service scenario: requirements, APIs, data, components, failures and tradeoffs.','Keep one main message per slide and trace a real request through the design.'],
 ['Explain a complex algorithm','Give a five-minute walkthrough of a DP or graph question with a diagram and one small trace.','Define notation, explain the invariant and justify time and space complexity.'],
 ['Handle design questions','Prepare five audience questions about your architecture and give concise answers.','Acknowledge uncertainty, identify assumptions and avoid claiming unsupported guarantees.']],
 ['Group Discussions',
 ['Lead an architecture discussion','Hold a 15-minute peer discussion comparing fan-out on read and write. Solo alternative: write both positions and a synthesis.','Invite contributions, compare workload assumptions and record unresolved issues.'],
 ['Review a proposal','Review a peer design or your own earlier draft. Identify two strengths, two risks and one clarifying question.','Give specific, actionable feedback tied to requirements rather than personal preference.'],
 ['Record a decision','Write a decision record after a discussion: context, alternatives, decision, consequences and review trigger.','Represent dissent fairly and distinguish a decision from a hypothesis.']],
 ['Interview Communication',
 ['Clarify before solving','Practise the first five minutes of a graph interview: restate the task, ask constraints and trace an example.','Avoid assuming edge-weight restrictions or graph direction; confirm the output contract.'],
 ['Explain a correction','Describe an incorrect approach, its counterexample and your corrected algorithm aloud.','Make the reasoning visible and explain why the new approach handles the failure.'],
 ['Close the interview','Give a two-minute summary of your solution, complexity, tests and remaining limitations.','Prioritise concrete evidence and identify unfinished work honestly.']]
];
advanced.softSkills=advancedSoft.map(([title,...tasks],i)=>({id:`advanced-soft-${i+1}`,title:`Unit ${i+1} · ${title}`,outcome:`Practise ${title.toLowerCase()} with technical scenarios.`,activities:tasks.map(([name,prompt,review],j)=>activity(`advanced-soft-${i+1}-${j+1}`,name,prompt,review))}));
advanced.designAreas = [
 {title:'High-Level Design (HLD)',activities:[
 activity('advanced-hld-1','Requirements and scale','For the URL-shortener scenario, define functional requirements, latency targets, read/write ratio and rough capacity estimates. State your assumptions.','Keep estimates dimensionally consistent and connect each requirement to a design decision.'),
 activity('advanced-hld-2','Components and request flow','Draw the URL-shortener architecture and trace create-link and redirect requests through APIs, cache and storage.','Identify sources of truth, failure points and responsibilities without treating a diagram as a complete design.'),
 activity('advanced-hld-3','API and data contracts','Specify create-link, redirect and delete-link behaviour, including validation, authentication where needed and error cases.','Define stable identifiers, ownership, expiry and consistency expectations.') ]},
 {title:'System Architecture Fundamentals',activities:[
 activity('advanced-architecture-1','Replication and consistency','For a learning platform, compare read replicas with primary reads for recently updated progress.','Explain replication lag, read-after-write expectations and which operations require stronger guarantees.'),
 activity('advanced-architecture-2','Queues and retries','Trace notification delivery when a worker crashes after sending but before acknowledging a queue message.','Explain duplicate delivery, idempotency limits, backoff and dead-letter handling.'),
 activity('advanced-architecture-3','Caching and failure recovery','Design cache invalidation and fallback for a frequently read question catalogue.','Cover stale reads, cache stampedes, outage behaviour and observable metrics.') ]},
 {title:'Common System Design Problems',activities:advanced.systemDesign}
];
const expert = programmeCohorts.expert;
const expertTraining = [
 ['Contest-Focused Training',
 ['Build a contest preparation plan','Choose one question from each Expert unit. Classify each as familiar, uncertain or unfamiliar and plan three practice sessions around the gaps.','Balance technique learning, independent attempts and upsolving; define an observable target for each session.'],
 ['Read and rank a problem set','Read four unattempted questions in ten minutes without solving them. Rank by confidence, likely complexity and implementation risk.','Record your assumptions and revisit the ranking after attempting the questions.'],
 ['Validate a reusable technique','Choose a flow, string or range-structure implementation you have written. List its preconditions and construct five boundary tests.','Cover empty or minimal cases where permitted, numeric limits and assumptions that cannot be silently violated.']],
 ['Complex Problem-Solving Techniques',
 ['Justify a flow reduction','Choose a Unit 1 matching or flow question. Map a valid original solution to a network solution and explain the reverse mapping.','Define capacities, prove feasibility in both directions and relate the objective values.'],
 ['Design a compressed state','Choose a Unit 2 question. Identify equivalent histories that can share a DP state and explain which information cannot be discarded.','Specify transitions, base cases and state count; give a counterexample to an insufficient state.'],
 ['Connect two techniques','Choose a Unit 3 string question and describe how preprocessing supports its later queries.','Separate build cost from query cost and explain why preprocessing preserves the required information.']],
 ['Advanced Tricks & Tactics',
 ['Prove a bitmask identity','For a bitmask DP question, derive how to enumerate submasks and explain why the loop terminates.','Handle the zero submask explicitly and justify the total enumeration cost rather than guessing it.'],
 ['Compress coordinates safely','Choose an ordered-data problem and describe coordinate compression, including duplicates and mapping results back.','Explain which order properties survive and why numeric distances do not automatically survive compression.'],
 ['Find a minimal counterexample','Take a failed greedy or DP idea and shrink its failing input while preserving the failure.','Present the expected result, incorrect result and the precise violated assumption.']],
 ['High-Difficulty Coding Contests',
 ['Two-hour expert practice round','Select one unattempted question each from Units 1, 2 and 3. Use 15 minutes to plan, 90 to solve and 15 to test.','Record independent attempts and verification evidence. Timing is self-managed; there is no live judging or automatic ranking.'],
 ['Mixed-technique challenge round','Select one question each from Units 4, 5 and 6 for a 150-minute independent session. Set a checkpoint for switching tasks when blocked.','Explain your task order, checkpoint decisions and how you protected final testing time.'],
 ['Post-contest upsolve','Choose an unsolved question from either round. Read the smallest helpful hint, finish the reasoning and reattempt without notes later.','Document the missing insight, a correctness argument and one regression test.']],
 ['Contest Strategy & Performance Analysis',
 ['Analyse time allocation','Create a log of reading, modelling, implementation and debugging time for three attempted questions.','Identify a bottleneck using evidence and propose one measurable change for the next round.'],
 ['Classify failures','Review five unsuccessful attempts and classify the causes: interpretation, technique, proof, implementation or testing.','Avoid counting all failures as lack of practice; associate each category with a targeted exercise.'],
 ['Review skip decisions','Compare your initial problem ranking with actual progress and identify a question you should have skipped or revisited earlier.','State a concrete decision rule and discuss when that rule could mislead you.']]
];
expert.trainingAreas=expertTraining.map(([title,...tasks],i)=>({id:`expert-strand-${i+1}`,title,activities:tasks.map(([name,prompt,review],j)=>activity(`expert-strand-${i+1}-${j+1}`,name,prompt,review))}));
const expertDesign = [
 ['Low-Level Design (LLD)',
 ['Specify reservation contracts','For the seat-booking scenario, define interfaces for creating, confirming and expiring a hold. Include errors and preconditions.','Keep transitions explicit, prevent double confirmation and define behaviour after expiry.'],
 ['Trace a state machine','Draw order states from creation through payment, cancellation and refund. Trace a retry arriving after cancellation.','Reject invalid transitions, define idempotent operations and explain who owns state changes.'],
 ['Make time testable','Design an expiring-hold service with an injectable clock and a deterministic expiry policy.','Test exact-boundary behaviour and avoid relying on real sleeps in unit tests.']],
 ['Object-Oriented Design',
 ['Assign responsibilities','Model vehicles, parking spaces, allocation and pricing for a multi-floor parking lot. Explain each responsibility.','Separate allocation from pricing and avoid placing all behaviour in a single manager object.'],
 ['Prefer composition where appropriate','Design interchangeable pricing policies without subclassing every combination of vehicle and customer type.','Explain extension points and show how one new policy can be added without changing unrelated classes.'],
 ['Preserve substitutability','Define a storage interface used by a task scheduler and compare in-memory and persistent implementations.','Specify shared guarantees and identify behaviours that callers must not assume.']],
 ['Design Patterns',
 ['Strategy for eviction','Use a strategy interface to support FIFO and LRU eviction in a bounded cache.','Define how access and removal events update policy state and preserve capacity invariants.'],
 ['Observer with failure handling','Design delivery of order-status notifications to multiple subscribers.','Specify unsubscribe behaviour, subscriber failures and whether notification is synchronous or asynchronous.'],
 ['Factory and adapter boundaries','Design a provider factory and adapter interface for two notification providers with different APIs.','Keep provider-specific errors behind a clear contract and avoid introducing patterns without a concrete need.']],
 ['Class & Component Design',
 ['Define component boundaries','Split a scheduler into task storage, scheduling policy, execution and retry components. Draw dependency directions.','Identify ownership, avoid dependency cycles and specify how execution results update state.'],
 ['Protect concurrent invariants','Design a bounded booking component under two simultaneous reservation requests for the same seat.','Identify the atomic operation and explain why a separate check then write is unsafe.'],
 ['Plan component tests','For a payment workflow, list contract tests, state-transition tests and provider-failure tests.','Cover duplicate callbacks, ambiguous timeouts and recovery without calling a real payment provider.']]
];
expert.designAreas=expertDesign.map(([title,...tasks],i)=>({title,activities:tasks.map(([name,prompt,review],j)=>activity(`expert-design-area-${i+1}-${j+1}`,name,prompt,review))}));
expert.designAreas.push({title:'Practical Design Problems',activities:expert.systemDesign});
const expertSoft = [
 ['Advanced Technical Communication',
 ['Write a decision memo','Compare two designs for a retryable payment workflow in a one-page memo: requirements, alternatives, recommendation and risk.','Make assumptions explicit, address duplicate effects and state what evidence could change the decision.'],
 ['Communicate uncertainty','Give a two-minute incident update when the root cause is not yet confirmed.','Separate known impact, hypotheses and next investigation steps without implying certainty.'],
 ['Explain a migration plan','Present a staged migration from one data store to another, including validation and rollback criteria.','Distinguish data correctness checks from performance checks and define a safe stopping condition.'],
 ['Review a technical proposal','Write feedback on a peer architecture or your own previous draft, prioritising the three most consequential risks.','Link feedback to requirements and suggest actionable investigation or changes.']],
 ['Explaining Complex Solutions',
 ['Explain a reduction','Present a flow reduction to a learner familiar with graphs but unfamiliar with the problem.','Explain the mapping, capacities and correctness in both directions before discussing code.'],
 ['Explain digit DP','Use a small number bound to explain state, tightness, leading zeros and transitions for a digit-DP question.','Show why each state component matters and account for zero according to the problem statement.'],
 ['Explain an invariant visually','Draw how an advanced data structure changes during three operations and narrate its invariant.','Show intermediate states and connect local updates to global correctness.'],
 ['Explain a tradeoff at two levels','Explain the same cache design in a one-minute nontechnical summary and a five-minute engineering walkthrough.','Preserve accuracy while adapting detail; include a limitation in both versions.']],
 ['Technical Discussions & Presentations',
 ['Lead a design review','Run a 20-minute review of a booking system, covering requirements, concurrency, failure recovery and testing. Solo alternative: write objections and responses.','Give each concern a disposition and record unresolved questions without forcing agreement.'],
 ['Defend a design choice','Prepare three objections to your chosen design pattern and respond with evidence and alternatives.','Avoid defending a pattern merely because it is familiar; explain when you would remove it.'],
 ['Present a contest retrospective','Give a five-minute presentation of one practice round: choices, failures, corrections and next practice goals.','Use concrete examples and distinguish outcomes from controllable process improvements.'],
 ['Close with actionable decisions','Summarise a technical discussion in a decision record with owners, follow-up questions and validation criteria.','Separate agreed actions from suggestions and state how completion will be assessed.']]
];
expert.softSkills=expertSoft.map(([title,...tasks],i)=>({id:`expert-soft-${i+1}`,title:`Unit ${i+1} · ${title}`,outcome:`Practise ${title.toLowerCase()} through technical scenarios and self-review.`,activities:tasks.map(([name,prompt,review],j)=>activity(`expert-soft-${i+1}-${j+1}`,name,prompt,review))}));
