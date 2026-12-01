import type { IProblem } from "@/models/Problem";

export const FALLBACK_PROBLEMS: (IProblem & { id: string; _id: string })[] = [
  {
    id: "t1",
    _id: "t1",
    title: "Two Sum",
    level: "Easy",
    topics: "Array, Hash Table",
    companies: "Google, Amazon, Meta",
    description:
      "Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice. You can return the answer in any order.",
    examples:
      "Example 1:\nInput: nums = [2,7,11,15], target = 9\nOutput: [0,1]\nExplanation: Because nums[0] + nums[1] == 9, we return [0, 1].\n\nExample 2:\nInput: nums = [3,2,4], target = 6\nOutput: [1,2]",
    constraints:
      "2 <= nums.length <= 10^4\n-10^9 <= nums[i] <= 10^9\n-10^9 <= target <= 10^9\nOnly one valid answer exists.",
    testCases: [
      { input: "[2,7,11,15]\n9", output: "[0,1]" },
      { input: "[3,2,4]\n6", output: "[1,2]" },
    ],
    like: 1420,
    dislike: 38,
    similarQuestions: [],
    solutions: [],
  },
  {
    id: "t2",
    _id: "t2",
    title: "Valid Parentheses",
    level: "Easy",
    topics: "String, Stack",
    companies: "Amazon, Microsoft, Bloomberg",
    description:
      "Given a string `s` containing just the characters `'('`, `')'`, `'{'`, `'}'`, `'['` and `']'`, determine if the input string is valid.\n\nAn input string is valid if open brackets are closed by the same type of brackets and in the correct order.",
    examples:
      'Example 1:\nInput: s = "()"\nOutput: true\n\nExample 2:\nInput: s = "()[]{}"\nOutput: true\n\nExample 3:\nInput: s = "(]"\nOutput: false',
    constraints:
      "1 <= s.length <= 10^4\ns consists of parentheses only '()[]{}'.",
    testCases: [
      { input: "()", output: "true" },
      { input: "()[]{}", output: "true" },
      { input: "(]", output: "false" },
    ],
    like: 980,
    dislike: 24,
    similarQuestions: [],
    solutions: [],
  },
  {
    id: "t3",
    _id: "t3",
    title: "Binary Search",
    level: "Easy",
    topics: "Array, Binary Search",
    companies: "Google, Apple, Uber",
    description:
      "Given an array of integers `nums` which is sorted in ascending order, and an integer `target`, write a function to search `target` in `nums`. If `target` exists, then return its index. Otherwise, return `-1`.\n\nYou must write an algorithm with `O(log n)` runtime complexity.",
    examples:
      "Example 1:\nInput: nums = [-1,0,3,5,9,12], target = 9\nOutput: 4\n\nExample 2:\nInput: nums = [-1,0,3,5,9,12], target = 2\nOutput: -1",
    constraints:
      "1 <= nums.length <= 10^4\n-10^4 < nums[i], target < 10^4\nAll the integers in nums are unique and sorted in ascending order.",
    testCases: [
      { input: "[-1,0,3,5,9,12]\n9", output: "4" },
      { input: "[-1,0,3,5,9,12]\n2", output: "-1" },
    ],
    like: 760,
    dislike: 15,
    similarQuestions: [],
    solutions: [],
  },
  {
    id: "t4",
    _id: "t4",
    title: "Maximum Subarray",
    level: "Medium",
    topics: "Array, Dynamic Programming, Divide and Conquer",
    companies: "Microsoft, LinkedIn, Amazon",
    description:
      "Given an integer array `nums`, find the subarray with the largest sum, and return its sum.",
    examples:
      "Example 1:\nInput: nums = [-2,1,-3,4,-1,2,1,-5,4]\nOutput: 6\nExplanation: The subarray [4,-1,2,1] has the largest sum 6.\n\nExample 2:\nInput: nums = [1]\nOutput: 1",
    constraints: "1 <= nums.length <= 10^5\n-10^4 <= nums[i] <= 10^4",
    testCases: [
      { input: "[-2,1,-3,4,-1,2,1,-5,4]", output: "6" },
      { input: "[1]", output: "1" },
    ],
    like: 1180,
    dislike: 42,
    similarQuestions: [],
    solutions: [],
  },
  {
    id: "t5",
    _id: "t5",
    title: "Climbing Stairs",
    level: "Easy",
    topics: "Dynamic Programming, Math",
    companies: "Amazon, Adobe, Google",
    description:
      "You are climbing a staircase. It takes `n` steps to reach the top.\n\nEach time you can either climb `1` or `2` steps. In how many distinct ways can you climb to the top?",
    examples:
      "Example 1:\nInput: n = 2\nOutput: 2\n\nExample 2:\nInput: n = 3\nOutput: 3",
    constraints: "1 <= n <= 45",
    testCases: [
      { input: "2", output: "2" },
      { input: "3", output: "3" },
    ],
    like: 840,
    dislike: 19,
    similarQuestions: [],
    solutions: [],
  },
  {
    id: "t6",
    _id: "t6",
    title: "Merge K Sorted Lists",
    level: "Hard",
    topics: "Linked List, Heap (Priority Queue), Divide and Conquer",
    companies: "Meta, Google, Amazon",
    description:
      "You are given an array of `k` linked-lists `lists`, each linked-list is sorted in ascending order.\n\nMerge all the linked-lists into one sorted linked-list and return it.",
    examples:
      "Example 1:\nInput: lists = [[1,4,5],[1,3,4],[2,6]]\nOutput: [1,1,2,3,4,4,5,6]",
    constraints:
      "k == lists.length\n0 <= k <= 10^4\n0 <= lists[i].length <= 500\n-10^4 <= lists[i][j] <= 10^4",
    testCases: [{ input: "[[1,4,5],[1,3,4],[2,6]]", output: "[1,1,2,3,4,4,5,6]" }],
    like: 910,
    dislike: 31,
    similarQuestions: [],
    solutions: [],
  },
  {
    id: "t7",
    _id: "t7",
    title: "LRU Cache",
    level: "Medium",
    topics: "Hash Table, Linked List, Design",
    companies: "Amazon, Meta, Microsoft",
    description:
      "Design a data structure that follows the constraints of a Least Recently Used (LRU) cache.\n\nImplement the `LRUCache` class with `O(1)` average time complexity for both `get` and `put`.",
    examples:
      'Example 1:\nInput: ["LRUCache","put","put","get","put","get","put","get","get","get"]\n[[2],[1,1],[2,2],[1],[3,3],[2],[4,4],[1],[3],[4]]\nOutput: [null,null,null,1,null,-1,null,-1,3,4]',
    constraints: "1 <= capacity <= 3000\n0 <= key <= 10^4\n0 <= value <= 10^5",
    testCases: [],
    like: 1050,
    dislike: 29,
    similarQuestions: [],
    solutions: [],
  },
  {
    id: "t8",
    _id: "t8",
    title: "Number of Islands",
    level: "Medium",
    topics: "Graph, DFS, BFS, Matrix",
    companies: "Amazon, Google, Bloomberg",
    description:
      "Given an `m x n` 2D binary grid `grid` which represents a map of `'1'`s (land) and `'0'`s (water), return the number of islands.",
    examples:
      'Example 1:\nInput: grid = [["1","1","1","1","0"],["1","1","0","1","0"],["1","1","0","0","0"],["0","0","0","0","0"]]\nOutput: 1',
    constraints: "m == grid.length\nn == grid[i].length\n1 <= m, n <= 300",
    testCases: [],
    like: 1120,
    dislike: 22,
    similarQuestions: [],
    solutions: [],
  },
  {
    id: "t9",
    _id: "t9",
    title: "Word Ladder",
    level: "Hard",
    topics: "Graph, BFS, Hash Table",
    companies: "Amazon, LinkedIn, Google",
    description:
      "Given two words, `beginWord` and `endWord`, and a dictionary `wordList`, return the number of words in the shortest transformation sequence from `beginWord` to `endWord`, or `0` if no such sequence exists.",
    examples:
      'Example 1:\nInput: beginWord = "hit", endWord = "cog", wordList = ["hot","dot","dog","lot","log","cog"]\nOutput: 5',
    constraints: "1 <= beginWord.length <= 10\n1 <= wordList.length <= 5000",
    testCases: [],
    like: 670,
    dislike: 18,
    similarQuestions: [],
    solutions: [],
  },
  {
    id: "t10",
    _id: "t10",
    title: "Trapping Rain Water",
    level: "Hard",
    topics: "Array, Two Pointers, Stack",
    companies: "Google, Amazon, Goldman Sachs",
    description:
      "Given `n` non-negative integers representing an elevation map where the width of each bar is `1`, compute how much water it can trap after raining.",
    examples:
      "Example 1:\nInput: height = [0,1,0,2,1,0,1,3,2,1,2,1]\nOutput: 6",
    constraints: "n == height.length\n1 <= n <= 2 * 10^4\n0 <= height[i] <= 10^5",
    testCases: [{ input: "[0,1,0,2,1,0,1,3,2,1,2,1]", output: "6" }],
    like: 1540,
    dislike: 27,
    similarQuestions: [],
    solutions: [],
  },
];
