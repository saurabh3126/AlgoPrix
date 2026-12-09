import { basicQuestions } from './basic-cohort.js';
import { ServiceError } from './judge0.js';
import { readProblems } from './content.js';
import { dsaProblems, dsaTopics } from './dsa-catalog.js';
import { projects } from './catalog.js';
import { programmeCohorts } from './programme-cohorts.js';
export const practiceSections = [{ id: 'dsa', title: 'DSA', subtitle: 'Data Structures & Algorithms', description: 'Build from programming fundamentals to advanced algorithms, one topic at a time.', href: '/practice/dsa' }];
const designIds = () => ['advanced', 'expert'].flatMap(level => [
  ...(programmeCohorts[level]?.designAreas || []).flatMap(area => area.activities.map(a => a.id)),
  ...(programmeCohorts[level]?.systemDesign || []).map(a => a.id)
]);
const trackableExtraIds = new Set([...projects.map(p => p.id), ...designIds()]);
const originalProblems = [
  { id: 'pair-target', title: 'A pair with a target', difficulty: 'Easy', topic: 'Two pointers', statement: 'Given a sorted ascending array of integers and a target, return the zero-based indices of two distinct elements whose sum equals the target. Return [-1, -1] if no pair exists. If several pairs exist, any valid pair is acceptable.', constraints: ['0 ≤ n ≤ 100,000', 'Values and target are integers between -1,000,000 and 1,000,000', 'The input array is already sorted.'], examples: [{ input: 'values = [1, 3, 4, 8], target = 7', output: '[1, 2]', why: '3 + 4 = 7.' }, { input: 'values = [2], target = 4', output: '[-1, -1]', why: 'An element cannot be paired with itself.' }], hint: 'Start at opposite ends. Which pointer should move when the sum is too small?', approach: 'Keep left and right pointers. If their sum is below the target, increment left; if above, decrement right. Stop on equality or when the pointers meet. The sorted order makes each discarded candidate safe.', complexity: 'O(n) time, O(1) auxiliary space.', lesson: 'two-pointers' },
  { id: 'range-sums', title: 'Answer range sums', difficulty: 'Easy', topic: 'Prefix sums', statement: 'Given an integer array and a list of half-open ranges [left, right), return the sum for each range in the same order. An empty range has sum zero.', constraints: ['0 ≤ n ≤ 100,000', '0 ≤ number of queries ≤ 100,000', '0 ≤ left ≤ right ≤ n', 'Values are between -10,000 and 10,000.'], examples: [{ input: 'values = [2, 4, 1, 7], queries = [[1, 3], [0, 4], [2, 2]]', output: '[5, 14, 0]', why: 'The right endpoint is excluded.' }], hint: 'Store the sum of all values before each position.', approach: 'Build prefix with n + 1 entries, beginning with zero. For each query return prefix[right] - prefix[left]. Preprocessing once avoids scanning every range.', complexity: 'O(n + q) time and O(n) auxiliary space, excluding the output.', lesson: 'arrays' },
  { id: 'lower-bound', title: 'First position at least target', difficulty: 'Easy', topic: 'Binary search', statement: 'Given a sorted ascending integer array, return the index of the first value greater than or equal to target. Return the array length if no such value exists.', constraints: ['0 ≤ n ≤ 100,000', 'Duplicates are allowed.', 'Values and target are between -1,000,000 and 1,000,000.'], examples: [{ input: 'values = [1, 4, 4, 9], target = 4', output: '1', why: 'The first 4 is at index 1.' }, { input: 'values = [], target = 3', output: '0', why: 'The empty array has length zero.' }], hint: 'Maintain a half-open search interval and keep a matching midpoint in the candidate range.', approach: 'Start lo = 0 and hi = n. While lo < hi, inspect mid. If values[mid] < target, set lo = mid + 1; otherwise set hi = mid. Return lo.', complexity: 'O(log n) time for nonempty input, O(1) auxiliary space.', lesson: 'binary-search' },
  { id: 'best-window', title: 'Best fixed-size window', difficulty: 'Easy', topic: 'Sliding window', statement: 'Return the maximum sum of any contiguous subarray containing exactly k values. Negative sums are valid; do not return zero unless it is the actual maximum.', constraints: ['1 ≤ k ≤ n ≤ 100,000', 'Each value is between -10,000 and 10,000.'], examples: [{ input: 'values = [2, 1, 5, 1, 3], k = 3', output: '9', why: '[5, 1, 3] has the largest sum.' }, { input: 'values = [-5, -2, -8], k = 2', output: '-7', why: 'The best sum may be negative.' }], hint: 'Initialise both the running sum and the best sum from the first complete window.', approach: 'Sum the first k elements. Slide right by adding the entering value and subtracting the leaving value. Update the maximum after each shift.', complexity: 'O(n) time, O(1) auxiliary space.', lesson: 'sliding-window' },
  { id: 'shortest-hops', title: 'Shortest route in hops', difficulty: 'Medium', topic: 'Graphs', statement: 'Given an undirected unweighted graph with vertices 0 through n - 1, return the minimum number of edges from source to target. Return -1 if target is unreachable. Edges are given as pairs of vertex indices.', constraints: ['1 ≤ n ≤ 100,000', '0 ≤ number of edges ≤ 200,000', 'source and target are valid vertex indices.', 'Self-loops and repeated edges may appear.'], examples: [{ input: 'n = 5, edges = [[0, 1], [1, 2], [0, 3], [3, 2]], source = 0, target = 2', output: '2', why: 'Either 0 → 1 → 2 or 0 → 3 → 2 uses two edges.' }, { input: 'n = 1, edges = [], source = 0, target = 0', output: '0', why: 'No travel is needed.' }], hint: 'Explore by distance from the source and mark a vertex when it enters the queue.', approach: 'Build adjacency lists in both directions. Run BFS from source, assigning each unseen neighbour distance[current] + 1. Return the target distance, or -1 if it remains unseen.', complexity: 'O(V + E) time and O(V + E) space including the adjacency lists.', lesson: 'bfs' },
  { id: 'balanced-brackets', title: 'Balanced brackets', difficulty: 'Medium', topic: 'Stacks', statement: 'Given a string containing only (), [] and {}, determine whether every opening bracket is closed by the same type in the correct nesting order. Return true or false. The empty string is balanced.', constraints: ['0 ≤ string length ≤ 100,000', 'Only the six bracket characters occur.'], examples: [{ input: 'text = "([]{})"', output: 'true', why: 'Every closing bracket matches the most recent opening bracket.' }, { input: 'text = "([)]"', output: 'false', why: 'The pairs cross instead of nesting.' }], hint: 'Which data structure gives you the most recently opened bracket?', approach: 'Push opening brackets onto a stack. For each closing bracket, reject if the stack is empty or its top is not the corresponding opening bracket. Otherwise pop. Accept only if the stack is empty at the end.', complexity: 'O(n) time and O(n) worst-case auxiliary space.', lesson: null }
];
export const problems = [...originalProblems.map(problem => {
  const topic = problem.topic === 'Graphs' ? 'Graph traversal' : problem.topic;
  return { ...problem, topic, section: 'dsa', stage: dsaTopics.find(item => item.name === topic)?.stage || 'Intermediate' };
}), ...dsaProblems, ...basicQuestions];
export function createPractice(database) {
  return {
    async bookmarks(userId) { const problems = await readProblems(database); return { ids: (await database.getBookmarks(userId)).map(row => row.problemId).filter(id => problems.some(problem => problem.id === id)) }; },
    async save(userId, id, input) {
      const problems = await readProblems(database);
      if (!problems.some(problem => problem.id === id)) throw new ServiceError(404, 'Problem not found.');
      if (!input || typeof input.saved !== 'boolean') throw new ServiceError(400, 'saved must be a boolean.');
      await database.saveBookmark(userId, id, input.saved);
      return this.bookmarks(userId);
    },
    async solved(userId) {
      const problems = await readProblems(database);
      const validIds = new Set([...problems.map(p => p.id), ...trackableExtraIds]);
      const rows = (await database.getSolvedProblems?.(userId).catch(() => [])) || [];
      return { ids: rows.map(row => row.problemId).filter(id => validIds.has(id)) };
    },
    async markSolved(userId, id, input) {
      const problems = await readProblems(database);
      const exists = problems.some(p => p.id === id) || trackableExtraIds.has(id);
      if (!exists) throw new ServiceError(404, 'Problem not found.');
      if (!input || typeof input.solved !== 'boolean') throw new ServiceError(400, 'solved must be a boolean.');
      await database.saveSolvedProblem(userId, id, input.solved);
      return this.solved(userId);
    }
  };
}
