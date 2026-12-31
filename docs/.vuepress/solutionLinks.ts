// Navigation and breadcrumbs share the same solution names and landing pages.
export const solutions = [
  { title: '1v1 视频社交', root: '/solution/1v1_video/' },
  { title: 'AI/人工客服', root: '/solution/customer_service/' },
  { title: 'AI 社交', root: '/solution/ai_social/' },
  { title: '语聊房', root: '/solution/chatroom/' },
]

export const solutionLinks = solutions.map(({ title, root }) => ({
  text: title,
  link: `${root}overview.html`,
}))

export const getSolution = (path: string) =>
  solutions.find(({ root }) => path.startsWith(root))
