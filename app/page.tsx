'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent, AIAgentResponse } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { useLyzrAgentEvents } from '@/lib/lyzrAgentEvents'
import { AgentActivityPanel } from '@/components/AgentActivityPanel'
import { HiOutlineHome, HiOutlineDocumentText, HiOutlineChartBar, HiOutlinePhotograph, HiOutlineSearch, HiOutlineDownload, HiOutlineClipboardCopy, HiOutlineCheck, HiOutlinePlusSm, HiOutlineX, HiOutlineRefresh, HiOutlineChevronDown, HiOutlineChevronRight, HiOutlineLightningBolt, HiOutlineTag, HiOutlineTrendingUp, HiOutlineExternalLink, HiOutlineMenu } from 'react-icons/hi'

// ---- AGENT IDS ----
const CONTENT_COORDINATOR_ID = '6997347b6193c0774e0bbb73'
const SEO_ANALYST_ID = '69973491af750e230a90288b'
const GRAPHIC_DESIGNER_ID = '6997349f4244c70789da254c'

// ---- THEME ----
const THEME_VARS: React.CSSProperties & Record<string, string> = {
  '--background': '30 40% 98%',
  '--foreground': '20 40% 10%',
  '--card': '30 40% 96%',
  '--card-foreground': '20 40% 10%',
  '--primary': '24 95% 53%',
  '--primary-foreground': '30 40% 98%',
  '--secondary': '30 35% 92%',
  '--secondary-foreground': '20 40% 10%',
  '--accent': '12 80% 50%',
  '--accent-foreground': '30 40% 98%',
  '--muted': '30 30% 90%',
  '--muted-foreground': '20 25% 45%',
  '--border': '30 35% 88%',
  '--ring': '24 95% 53%',
  '--sidebar-bg': '30 38% 95%',
  '--radius': '0.875rem',
}

// ---- INTERFACES ----
interface ContentResponse {
  title?: string
  content?: string
  meta_description?: string
  research_summary?: string
  key_findings?: Array<{ finding?: string; source?: string }>
  suggested_tags?: string[]
  word_count?: number
}

interface SEOResponse {
  overall_score?: number
  keyword_analysis?: {
    primary_keywords?: Array<{ keyword?: string; density?: string; recommendation?: string }>
    missing_keywords?: string[]
  }
  readability?: {
    score?: number
    level?: string
    suggestions?: string[]
  }
  meta_suggestions?: {
    title_tag?: string
    meta_description?: string
    h1_suggestion?: string
  }
  competitor_comparison?: Array<{
    competitor_url?: string
    strengths?: string
    weaknesses?: string
    opportunities?: string
  }>
  recommendations?: Array<{
    category?: string
    priority?: string
    action?: string
  }>
}

interface GraphicResponse {
  description?: string
  style_notes?: string
  format?: string
}

interface ArtifactFile {
  file_url?: string
  name?: string
  format_type?: string
}

interface ActivityItem {
  type: 'content' | 'seo' | 'graphic'
  title: string
  timestamp: string
}

type Screen = 'dashboard' | 'content' | 'seo' | 'graphics'

// ---- SAMPLE DATA ----
const SAMPLE_CONTENT: ContentResponse = {
  title: 'The Future of AI in Content Marketing: A Complete Guide',
  content: '## Introduction\n\nArtificial Intelligence is revolutionizing how brands create, distribute, and optimize content. From automated writing assistants to predictive analytics, AI tools are becoming indispensable for modern marketers.\n\n## Key Trends in AI-Powered Marketing\n\n### 1. Personalized Content at Scale\n\nAI enables brands to create thousands of personalized content variations tailored to specific audience segments. Machine learning algorithms analyze user behavior to deliver the right message at the right time.\n\n### 2. Predictive Analytics\n\nPredictive models help marketers understand which content topics, formats, and distribution channels will drive the highest engagement before any content is even created.\n\n### 3. Automated SEO Optimization\n\nAI tools can now analyze search intent, suggest optimal keywords, and even restructure content for better search engine visibility.\n\n## Best Practices\n\n- Start with a clear content strategy before implementing AI tools\n- Use AI for data-driven insights, but maintain human oversight for brand voice\n- Continuously test and iterate on AI-generated content\n- Invest in training your team on AI-powered marketing platforms\n\n## Conclusion\n\nThe integration of AI in content marketing is not a future trend but a present reality. Brands that embrace these technologies early will gain a significant competitive advantage.',
  meta_description: 'Discover how AI is transforming content marketing with personalized content, predictive analytics, and automated SEO. Learn best practices for integrating AI into your marketing strategy.',
  research_summary: 'Research indicates that 61% of marketers already use AI in their content strategy. The global AI in marketing market is expected to reach $107.5 billion by 2028. Key areas of adoption include content personalization, customer segmentation, and performance prediction.',
  key_findings: [
    { finding: '61% of marketers currently use AI tools in their content strategy', source: 'HubSpot State of Marketing 2024' },
    { finding: 'AI-generated content can reduce production time by up to 50%', source: 'Content Marketing Institute' },
    { finding: 'Personalized content drives 6x higher conversion rates', source: 'McKinsey Digital Report' },
  ],
  suggested_tags: ['AI Marketing', 'Content Strategy', 'Machine Learning', 'Digital Marketing', 'SEO'],
  word_count: 312,
}

const SAMPLE_SEO: SEOResponse = {
  overall_score: 78,
  keyword_analysis: {
    primary_keywords: [
      { keyword: 'AI content marketing', density: '2.1%', recommendation: 'Increase usage slightly in subheadings' },
      { keyword: 'content strategy', density: '1.4%', recommendation: 'Good density, maintain current usage' },
      { keyword: 'marketing automation', density: '0.3%', recommendation: 'Consider adding more instances throughout the content' },
    ],
    missing_keywords: ['content optimization', 'AI writing tools', 'marketing ROI'],
  },
  readability: {
    score: 72,
    level: 'Intermediate',
    suggestions: [
      'Break up paragraphs longer than 3 sentences',
      'Add more transition words between sections',
      'Consider using bullet points for key statistics',
    ],
  },
  meta_suggestions: {
    title_tag: 'AI in Content Marketing: Complete 2025 Guide | Best Practices & Trends',
    meta_description: 'Learn how AI transforms content marketing with personalization, predictive analytics & automated SEO. Discover best practices for 2025.',
    h1_suggestion: 'The Ultimate Guide to AI-Powered Content Marketing in 2025',
  },
  competitor_comparison: [
    {
      competitor_url: 'competitor-blog.com/ai-marketing',
      strengths: 'Strong internal linking, comprehensive keyword coverage',
      weaknesses: 'Outdated statistics, lacks visual content',
      opportunities: 'Add interactive elements and case studies to differentiate',
    },
  ],
  recommendations: [
    { category: 'Keywords', priority: 'High', action: 'Add "content optimization" and "AI writing tools" to key sections' },
    { category: 'Structure', priority: 'Medium', action: 'Add FAQ schema markup for featured snippet opportunities' },
    { category: 'Technical', priority: 'Low', action: 'Optimize image alt tags with target keywords' },
  ],
}

const SAMPLE_ACTIVITIES: ActivityItem[] = [
  { type: 'content', title: 'Generated blog: "AI in Content Marketing"', timestamp: '2 minutes ago' },
  { type: 'seo', title: 'Analyzed SEO for landing page', timestamp: '15 minutes ago' },
  { type: 'graphic', title: 'Created social media banner', timestamp: '1 hour ago' },
]

// ---- HELPERS ----
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function formatTimestamp(): string {
  const now = new Date()
  return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-green-600'
  if (score >= 60) return 'text-yellow-600'
  return 'text-red-500'
}

function getScoreRingColor(score: number): string {
  if (score >= 80) return '#22c55e'
  if (score >= 60) return '#eab308'
  return '#ef4444'
}

function getPriorityColor(priority: string): string {
  const p = (priority ?? '').toLowerCase()
  if (p === 'high') return 'bg-red-100 text-red-700 border-red-200'
  if (p === 'medium') return 'bg-yellow-100 text-yellow-700 border-yellow-200'
  return 'bg-green-100 text-green-700 border-green-200'
}

// ---- ERROR BOUNDARY ----
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center" style={{ background: 'hsl(30 40% 98%)', color: 'hsl(20 40% 10%)' }}>
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-sm mb-4" style={{ color: 'hsl(20 25% 45%)' }}>{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 rounded-lg text-sm font-medium text-white" style={{ background: 'hsl(24 95% 53%)' }}>
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---- SCORE CIRCLE ----
function ScoreCircle({ score }: { score: number }) {
  const circumference = 2 * Math.PI * 54
  const offset = circumference - (score / 100) * circumference
  const color = getScoreRingColor(score)

  return (
    <div className="relative w-36 h-36 mx-auto">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="54" fill="none" stroke="hsl(30 35% 88%)" strokeWidth="8" />
        <circle cx="60" cy="60" r="54" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} className="transition-all duration-1000" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-3xl font-bold ${getScoreColor(score)}`}>{score}</span>
        <span className="text-xs" style={{ color: 'hsl(20 25% 45%)' }}>/ 100</span>
      </div>
    </div>
  )
}

// ---- SIDEBAR ----
function Sidebar({ activeScreen, onNavigate, mobileOpen, onClose }: { activeScreen: Screen; onNavigate: (s: Screen) => void; mobileOpen: boolean; onClose: () => void }) {
  const navItems: { id: Screen; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <HiOutlineHome className="w-5 h-5" /> },
    { id: 'content', label: 'Content Studio', icon: <HiOutlineDocumentText className="w-5 h-5" /> },
    { id: 'seo', label: 'SEO Analysis', icon: <HiOutlineChartBar className="w-5 h-5" /> },
    { id: 'graphics', label: 'Graphics Studio', icon: <HiOutlinePhotograph className="w-5 h-5" /> },
  ]

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/30 z-40 md:hidden" onClick={onClose} />
      )}
      <aside className={`fixed md:static top-0 left-0 z-50 h-screen w-64 flex flex-col border-r transition-transform duration-300 ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`} style={{ background: 'hsl(30 38% 95%)', borderColor: 'hsl(30 35% 88%)' }}>
        <div className="p-6 border-b" style={{ borderColor: 'hsl(30 35% 88%)' }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'hsl(24 95% 53%)' }}>
              <HiOutlineLightningBolt className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight" style={{ color: 'hsl(20 40% 10%)', letterSpacing: '-0.01em' }}>Marketing</h1>
              <p className="text-xs" style={{ color: 'hsl(20 25% 45%)' }}>Command Center</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const isActive = activeScreen === item.id
            return (
              <button key={item.id} onClick={() => { onNavigate(item.id); onClose() }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${isActive ? 'text-white shadow-md' : 'hover:bg-white/50'}`} style={isActive ? { background: 'hsl(24 95% 53%)', color: 'white' } : { color: 'hsl(20 25% 45%)' }}>
                {item.icon}
                {item.label}
              </button>
            )
          })}
        </nav>
        <div className="p-4 border-t" style={{ borderColor: 'hsl(30 35% 88%)' }}>
          <div className="rounded-xl p-3" style={{ background: 'hsl(30 40% 96%)' }}>
            <p className="text-xs font-medium mb-2" style={{ color: 'hsl(20 40% 10%)' }}>Powered by AI Agents</p>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full" style={{ background: 'hsl(24 95% 53%)' }} />
                <span className="text-xs" style={{ color: 'hsl(20 25% 45%)' }}>Content Coordinator</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full" style={{ background: 'hsl(12 80% 50%)' }} />
                <span className="text-xs" style={{ color: 'hsl(20 25% 45%)' }}>SEO Analyst</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                <span className="text-xs" style={{ color: 'hsl(20 25% 45%)' }}>Graphic Designer</span>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}

// ---- KEYWORD INPUT ----
function KeywordInput({ keywords, onChange }: { keywords: string[]; onChange: (kws: string[]) => void }) {
  const [inputVal, setInputVal] = useState('')

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && inputVal.trim()) {
      e.preventDefault()
      if (!keywords.includes(inputVal.trim())) {
        onChange([...keywords, inputVal.trim()])
      }
      setInputVal('')
    }
  }

  return (
    <div>
      <label className="block text-sm font-medium mb-2" style={{ color: 'hsl(20 40% 10%)', letterSpacing: '-0.01em' }}>Keywords</label>
      <div className="flex flex-wrap gap-2 mb-2">
        {keywords.map((kw, i) => (
          <span key={i} className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border" style={{ background: 'hsl(30 35% 92%)', borderColor: 'hsl(30 35% 88%)', color: 'hsl(20 40% 10%)' }}>
            <HiOutlineTag className="w-3 h-3" />
            {kw}
            <button onClick={() => onChange(keywords.filter((_, idx) => idx !== i))} className="ml-1 hover:opacity-70">
              <HiOutlineX className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>
      <input type="text" value={inputVal} onChange={(e) => setInputVal(e.target.value)} onKeyDown={handleKeyDown} placeholder="Type keyword and press Enter" className="w-full px-4 py-2.5 rounded-xl text-sm border outline-none focus:ring-2 transition-all" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)', color: 'hsl(20 40% 10%)', '--tw-ring-color': 'hsl(24 95% 53%)' } as React.CSSProperties} />
    </div>
  )
}

// ---- COPYABLE BOX ----
function CopyableBox({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    const success = await copyToClipboard(text)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="rounded-xl border p-4" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)' }}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium" style={{ color: 'hsl(20 25% 45%)' }}>{label}</span>
        <button onClick={handleCopy} className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg transition-all hover:opacity-80" style={{ color: 'hsl(24 95% 53%)' }}>
          {copied ? <><HiOutlineCheck className="w-3.5 h-3.5" /> Copied</> : <><HiOutlineClipboardCopy className="w-3.5 h-3.5" /> Copy</>}
        </button>
      </div>
      <p className="text-sm leading-relaxed" style={{ color: 'hsl(20 40% 10%)' }}>{text}</p>
    </div>
  )
}

// ---- DASHBOARD SCREEN ----
function DashboardScreen({ onNavigate, activities, sampleMode }: { onNavigate: (s: Screen) => void; activities: ActivityItem[]; sampleMode: boolean }) {
  const cards: { screen: Screen; icon: React.ReactNode; title: string; desc: string; color: string }[] = [
    { screen: 'content', icon: <HiOutlineDocumentText className="w-7 h-7" />, title: 'Content Studio', desc: 'Generate blog posts, social content, and marketing copy powered by AI research and writing agents.', color: 'hsl(24 95% 53%)' },
    { screen: 'seo', icon: <HiOutlineChartBar className="w-7 h-7" />, title: 'SEO Analysis', desc: 'Analyze content for SEO optimization, keyword density, readability, and competitor benchmarking.', color: 'hsl(12 80% 50%)' },
    { screen: 'graphics', icon: <HiOutlinePhotograph className="w-7 h-7" />, title: 'Graphics Studio', desc: 'Generate stunning marketing visuals including blog heroes, social posts, and banners with AI.', color: '#8b5cf6' },
  ]

  const displayActivities = sampleMode ? SAMPLE_ACTIVITIES : activities

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight" style={{ color: 'hsl(20 40% 10%)', letterSpacing: '-0.01em' }}>Marketing Command Center</h2>
        <p className="text-sm mt-1" style={{ color: 'hsl(20 25% 45%)' }}>Create, analyze, and optimize your marketing content with AI-powered tools.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {cards.map((card) => (
          <button key={card.screen} onClick={() => onNavigate(card.screen)} className="group text-left rounded-2xl border p-6 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 text-white transition-transform duration-300 group-hover:scale-110" style={{ background: card.color }}>
              {card.icon}
            </div>
            <h3 className="text-base font-semibold mb-2" style={{ color: 'hsl(20 40% 10%)', letterSpacing: '-0.01em' }}>{card.title}</h3>
            <p className="text-sm leading-relaxed mb-4" style={{ color: 'hsl(20 25% 45%)' }}>{card.desc}</p>
            <span className="inline-flex items-center gap-1 text-sm font-medium transition-all group-hover:gap-2" style={{ color: card.color }}>
              Open <HiOutlineChevronRight className="w-4 h-4" />
            </span>
          </button>
        ))}
      </div>

      <div className="rounded-2xl border p-6" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
        <h3 className="text-base font-semibold mb-4" style={{ color: 'hsl(20 40% 10%)', letterSpacing: '-0.01em' }}>Recent Activity</h3>
        {displayActivities.length === 0 ? (
          <p className="text-sm py-4 text-center" style={{ color: 'hsl(20 25% 45%)' }}>No recent activity. Start by generating content, analyzing SEO, or creating graphics.</p>
        ) : (
          <div className="space-y-3">
            {displayActivities.map((act, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3 rounded-xl border" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)' }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: act.type === 'content' ? 'hsl(24 95% 93%)' : act.type === 'seo' ? 'hsl(12 80% 93%)' : '#f3e8ff' }}>
                  {act.type === 'content' && <HiOutlineDocumentText className="w-4 h-4" style={{ color: 'hsl(24 95% 53%)' }} />}
                  {act.type === 'seo' && <HiOutlineChartBar className="w-4 h-4" style={{ color: 'hsl(12 80% 50%)' }} />}
                  {act.type === 'graphic' && <HiOutlinePhotograph className="w-4 h-4" style={{ color: '#8b5cf6' }} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: 'hsl(20 40% 10%)' }}>{act.title}</p>
                </div>
                <span className="text-xs flex-shrink-0" style={{ color: 'hsl(20 25% 45%)' }}>{act.timestamp}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ---- CONTENT STUDIO SCREEN ----
function ContentStudioScreen({ onActivity, sampleMode }: { onActivity: (a: ActivityItem) => void; sampleMode: boolean }) {
  const [topic, setTopic] = useState('')
  const [contentType, setContentType] = useState<'blog' | 'social'>('blog')
  const [keywords, setKeywords] = useState<string[]>([])
  const [tone, setTone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [contentData, setContentData] = useState<ContentResponse | null>(null)
  const [researchOpen, setResearchOpen] = useState(false)
  const [findingsOpen, setFindingsOpen] = useState(false)
  const [contentCopied, setContentCopied] = useState(false)
  const [loadingMsg, setLoadingMsg] = useState('')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const agentEvents = useLyzrAgentEvents(sessionId)

  useEffect(() => {
    if (sampleMode) {
      setContentData(SAMPLE_CONTENT)
      setTopic('AI in Content Marketing')
      setKeywords(['AI Marketing', 'Content Strategy'])
      setContentType('blog')
      setTone('Professional')
    }
  }, [sampleMode])

  const handleGenerate = async () => {
    if (!topic.trim()) return
    setLoading(true)
    setError('')
    setContentData(null)
    setLoadingMsg('Researching topic...')
    agentEvents.setProcessing(true)

    const msgParts = [`Topic: ${topic}`, `Content Type: ${contentType}`]
    if (keywords.length > 0) msgParts.push(`Keywords: ${keywords.join(', ')}`)
    if (tone) msgParts.push(`Tone: ${tone}`)
    const message = msgParts.join('\n')

    const timer = setTimeout(() => setLoadingMsg('Drafting content...'), 5000)

    try {
      const result = await callAIAgent(message, CONTENT_COORDINATOR_ID)
      clearTimeout(timer)
      if (result?.session_id) setSessionId(result.session_id)
      agentEvents.setProcessing(false)

      if (result?.success) {
        const data = result?.response?.result as ContentResponse
        setContentData(data ?? null)
        onActivity({ type: 'content', title: `Generated ${contentType}: "${data?.title ?? topic}"`, timestamp: formatTimestamp() })
      } else {
        setError(result?.error ?? result?.response?.message ?? 'Failed to generate content. Please try again.')
      }
    } catch (err) {
      clearTimeout(timer)
      agentEvents.setProcessing(false)
      setError('Network error. Please check your connection and try again.')
    }
    setLoading(false)
  }

  const handleCopyContent = async () => {
    const text = `${contentData?.title ?? ''}\n\n${contentData?.content ?? ''}`
    const success = await copyToClipboard(text)
    if (success) {
      setContentCopied(true)
      setTimeout(() => setContentCopied(false), 2000)
    }
  }

  const tags = Array.isArray(contentData?.suggested_tags) ? contentData.suggested_tags : []
  const findings = Array.isArray(contentData?.key_findings) ? contentData.key_findings : []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight" style={{ color: 'hsl(20 40% 10%)', letterSpacing: '-0.01em' }}>Content Studio</h2>
        <p className="text-sm mt-1" style={{ color: 'hsl(20 25% 45%)' }}>Generate high-quality content with AI-powered research and writing.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Input Panel */}
        <div className="lg:col-span-2 space-y-5">
          <div className="rounded-2xl border p-6 space-y-5" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'hsl(20 40% 10%)', letterSpacing: '-0.01em' }}>Topic</label>
              <input type="text" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g., The Future of AI in Content Marketing" className="w-full px-4 py-2.5 rounded-xl text-sm border outline-none focus:ring-2 transition-all" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)', color: 'hsl(20 40% 10%)' }} />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'hsl(20 40% 10%)', letterSpacing: '-0.01em' }}>Content Type</label>
              <div className="flex rounded-xl border overflow-hidden" style={{ borderColor: 'hsl(30 35% 88%)' }}>
                <button onClick={() => setContentType('blog')} className="flex-1 py-2.5 text-sm font-medium transition-all" style={contentType === 'blog' ? { background: 'hsl(24 95% 53%)', color: 'white' } : { background: 'white', color: 'hsl(20 25% 45%)' }}>
                  Blog Post
                </button>
                <button onClick={() => setContentType('social')} className="flex-1 py-2.5 text-sm font-medium transition-all" style={contentType === 'social' ? { background: 'hsl(24 95% 53%)', color: 'white' } : { background: 'white', color: 'hsl(20 25% 45%)' }}>
                  Social Media
                </button>
              </div>
            </div>

            <KeywordInput keywords={keywords} onChange={setKeywords} />

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'hsl(20 40% 10%)', letterSpacing: '-0.01em' }}>Tone (Optional)</label>
              <div className="relative">
                <select value={tone} onChange={(e) => setTone(e.target.value)} className="w-full px-4 py-2.5 rounded-xl text-sm border outline-none focus:ring-2 appearance-none transition-all" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)', color: 'hsl(20 40% 10%)' }}>
                  <option value="">Select a tone...</option>
                  <option value="Professional">Professional</option>
                  <option value="Casual">Casual</option>
                  <option value="Technical">Technical</option>
                  <option value="Persuasive">Persuasive</option>
                  <option value="Friendly">Friendly</option>
                </select>
                <HiOutlineChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: 'hsl(20 25% 45%)' }} />
              </div>
            </div>

            <button onClick={handleGenerate} disabled={loading || !topic.trim()} className="w-full py-3 rounded-xl text-sm font-semibold text-white transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg flex items-center justify-center gap-2" style={{ background: loading ? 'hsl(20 25% 45%)' : 'hsl(24 95% 53%)' }}>
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" /><path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
                  {loadingMsg}
                </>
              ) : (
                <>
                  <HiOutlineLightningBolt className="w-4 h-4" />
                  Generate Content
                </>
              )}
            </button>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="text-sm text-red-700">{error}</p>
                <button onClick={handleGenerate} className="mt-2 text-xs font-medium text-red-600 flex items-center gap-1 hover:underline">
                  <HiOutlineRefresh className="w-3.5 h-3.5" /> Retry
                </button>
              </div>
            )}
          </div>

          {/* Agent Activity */}
          <AgentActivityPanel
            isConnected={agentEvents.isConnected}
            events={agentEvents.events}
            thinkingEvents={agentEvents.thinkingEvents}
            lastThinkingMessage={agentEvents.lastThinkingMessage}
            activeAgentId={agentEvents.activeAgentId}
            activeAgentName={agentEvents.activeAgentName}
            isProcessing={agentEvents.isProcessing}
            className="rounded-2xl"
          />
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-3">
          {loading && !contentData && (
            <div className="rounded-2xl border p-8 space-y-4" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
              <div className="animate-pulse space-y-4">
                <div className="h-8 rounded-lg w-3/4" style={{ background: 'hsl(30 30% 90%)' }} />
                <div className="h-4 rounded-lg w-full" style={{ background: 'hsl(30 30% 90%)' }} />
                <div className="h-4 rounded-lg w-5/6" style={{ background: 'hsl(30 30% 90%)' }} />
                <div className="h-4 rounded-lg w-4/6" style={{ background: 'hsl(30 30% 90%)' }} />
                <div className="h-32 rounded-lg w-full" style={{ background: 'hsl(30 30% 90%)' }} />
                <div className="h-4 rounded-lg w-2/3" style={{ background: 'hsl(30 30% 90%)' }} />
              </div>
              <p className="text-sm text-center pt-4" style={{ color: 'hsl(20 25% 45%)' }}>{loadingMsg}</p>
            </div>
          )}

          {!loading && !contentData && (
            <div className="rounded-2xl border p-12 flex flex-col items-center justify-center text-center" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)', minHeight: '400px' }}>
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'hsl(30 35% 92%)' }}>
                <HiOutlineDocumentText className="w-8 h-8" style={{ color: 'hsl(20 25% 45%)' }} />
              </div>
              <h3 className="text-base font-semibold mb-2" style={{ color: 'hsl(20 40% 10%)' }}>Enter a topic to generate your first blog post</h3>
              <p className="text-sm max-w-sm" style={{ color: 'hsl(20 25% 45%)' }}>Our AI research and writing agents will create comprehensive, SEO-optimized content for you.</p>
            </div>
          )}

          {contentData && (
            <div className="space-y-5">
              {/* Title & Copy */}
              <div className="rounded-2xl border p-6" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
                <div className="flex items-start justify-between gap-4 mb-4">
                  <h3 className="text-xl font-bold leading-tight" style={{ color: 'hsl(20 40% 10%)', letterSpacing: '-0.01em' }}>{contentData?.title ?? 'Untitled'}</h3>
                  <button onClick={handleCopyContent} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium flex-shrink-0 border transition-all" style={{ borderColor: 'hsl(30 35% 88%)', color: contentCopied ? '#22c55e' : 'hsl(24 95% 53%)', background: 'white' }}>
                    {contentCopied ? <><HiOutlineCheck className="w-3.5 h-3.5" /> Copied!</> : <><HiOutlineClipboardCopy className="w-3.5 h-3.5" /> Copy All</>}
                  </button>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  {(contentData?.word_count ?? 0) > 0 && (
                    <span className="text-xs px-3 py-1 rounded-full border font-medium" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)', color: 'hsl(20 25% 45%)' }}>
                      {contentData.word_count} words
                    </span>
                  )}
                  {tags.map((tag, i) => (
                    <span key={i} className="text-xs px-3 py-1 rounded-full font-medium" style={{ background: 'hsl(24 95% 93%)', color: 'hsl(24 95% 40%)' }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Main Content */}
              <div className="rounded-2xl border p-6" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)' }}>
                <div style={{ color: 'hsl(20 40% 10%)', lineHeight: '1.55' }}>
                  {renderMarkdown(contentData?.content ?? '')}
                </div>
              </div>

              {/* Meta Description */}
              {contentData?.meta_description && (
                <CopyableBox label="Meta Description" text={contentData.meta_description} />
              )}

              {/* Research Summary */}
              {contentData?.research_summary && (
                <div className="rounded-2xl border overflow-hidden" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
                  <button onClick={() => setResearchOpen(!researchOpen)} className="w-full flex items-center justify-between p-5 text-left">
                    <div className="flex items-center gap-2">
                      <HiOutlineSearch className="w-4 h-4" style={{ color: 'hsl(24 95% 53%)' }} />
                      <span className="text-sm font-semibold" style={{ color: 'hsl(20 40% 10%)' }}>Research Summary</span>
                    </div>
                    {researchOpen ? <HiOutlineChevronDown className="w-4 h-4" style={{ color: 'hsl(20 25% 45%)' }} /> : <HiOutlineChevronRight className="w-4 h-4" style={{ color: 'hsl(20 25% 45%)' }} />}
                  </button>
                  {researchOpen && (
                    <div className="px-5 pb-5 border-t" style={{ borderColor: 'hsl(30 35% 88%)' }}>
                      <div className="pt-4" style={{ color: 'hsl(20 40% 10%)' }}>
                        {renderMarkdown(contentData.research_summary)}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Key Findings */}
              {findings.length > 0 && (
                <div className="rounded-2xl border overflow-hidden" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
                  <button onClick={() => setFindingsOpen(!findingsOpen)} className="w-full flex items-center justify-between p-5 text-left">
                    <div className="flex items-center gap-2">
                      <HiOutlineTrendingUp className="w-4 h-4" style={{ color: 'hsl(12 80% 50%)' }} />
                      <span className="text-sm font-semibold" style={{ color: 'hsl(20 40% 10%)' }}>Key Findings ({findings.length})</span>
                    </div>
                    {findingsOpen ? <HiOutlineChevronDown className="w-4 h-4" style={{ color: 'hsl(20 25% 45%)' }} /> : <HiOutlineChevronRight className="w-4 h-4" style={{ color: 'hsl(20 25% 45%)' }} />}
                  </button>
                  {findingsOpen && (
                    <div className="px-5 pb-5 space-y-3 border-t" style={{ borderColor: 'hsl(30 35% 88%)' }}>
                      <div className="pt-4 space-y-3">
                        {findings.map((f, i) => (
                          <div key={i} className="rounded-xl border p-4" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)' }}>
                            <p className="text-sm font-medium mb-1" style={{ color: 'hsl(20 40% 10%)' }}>{f?.finding ?? ''}</p>
                            <p className="text-xs flex items-center gap-1" style={{ color: 'hsl(20 25% 45%)' }}>
                              <HiOutlineExternalLink className="w-3 h-3" /> {f?.source ?? 'Unknown source'}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ---- SEO ANALYSIS SCREEN ----
function SEOScreen({ onActivity, sampleMode }: { onActivity: (a: ActivityItem) => void; sampleMode: boolean }) {
  const [contentInput, setContentInput] = useState('')
  const [competitorUrls, setCompetitorUrls] = useState<string[]>([])
  const [newUrl, setNewUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [seoData, setSeoData] = useState<SEOResponse | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const agentEvents = useLyzrAgentEvents(sessionId)

  useEffect(() => {
    if (sampleMode) {
      setSeoData(SAMPLE_SEO)
      setContentInput('AI is transforming content marketing...')
    }
  }, [sampleMode])

  const handleAnalyze = async () => {
    if (!contentInput.trim()) return
    setLoading(true)
    setError('')
    setSeoData(null)
    agentEvents.setProcessing(true)

    let message = `Analyze the following content for SEO:\n\n${contentInput}`
    if (competitorUrls.length > 0) {
      message += `\n\nCompetitor URLs: ${competitorUrls.join(', ')}`
    }

    try {
      const result = await callAIAgent(message, SEO_ANALYST_ID)
      if (result?.session_id) setSessionId(result.session_id)
      agentEvents.setProcessing(false)

      if (result?.success) {
        const data = result?.response?.result as SEOResponse
        setSeoData(data ?? null)
        onActivity({ type: 'seo', title: `SEO Analysis: score ${data?.overall_score ?? 'N/A'}`, timestamp: formatTimestamp() })
      } else {
        setError(result?.error ?? result?.response?.message ?? 'Failed to analyze SEO. Please try again.')
      }
    } catch (err) {
      agentEvents.setProcessing(false)
      setError('Network error. Please check your connection and try again.')
    }
    setLoading(false)
  }

  const addUrl = () => {
    if (newUrl.trim() && !competitorUrls.includes(newUrl.trim())) {
      setCompetitorUrls(prev => [...prev, newUrl.trim()])
      setNewUrl('')
    }
  }

  const primaryKeywords = Array.isArray(seoData?.keyword_analysis?.primary_keywords) ? seoData.keyword_analysis.primary_keywords : []
  const missingKeywords = Array.isArray(seoData?.keyword_analysis?.missing_keywords) ? seoData.keyword_analysis.missing_keywords : []
  const readabilitySuggestions = Array.isArray(seoData?.readability?.suggestions) ? seoData.readability.suggestions : []
  const competitors = Array.isArray(seoData?.competitor_comparison) ? seoData.competitor_comparison : []
  const recommendations = Array.isArray(seoData?.recommendations) ? seoData.recommendations : []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight" style={{ color: 'hsl(20 40% 10%)', letterSpacing: '-0.01em' }}>SEO Analysis</h2>
        <p className="text-sm mt-1" style={{ color: 'hsl(20 25% 45%)' }}>Analyze your content for search engine optimization and competitive insights.</p>
      </div>

      {/* Input Area */}
      <div className="rounded-2xl border p-6 space-y-5" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: 'hsl(20 40% 10%)' }}>Content or URL</label>
          <textarea value={contentInput} onChange={(e) => setContentInput(e.target.value)} placeholder="Paste your content here or enter a URL to analyze..." rows={5} className="w-full px-4 py-3 rounded-xl text-sm border outline-none focus:ring-2 resize-none transition-all" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)', color: 'hsl(20 40% 10%)' }} />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: 'hsl(20 40% 10%)' }}>Competitor URLs (Optional)</label>
          <div className="flex gap-2 mb-2">
            <input type="text" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addUrl() } }} placeholder="https://competitor.com/blog-post" className="flex-1 px-4 py-2.5 rounded-xl text-sm border outline-none focus:ring-2 transition-all" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)', color: 'hsl(20 40% 10%)' }} />
            <button onClick={addUrl} className="px-4 py-2.5 rounded-xl text-sm font-medium border transition-all hover:shadow-sm flex items-center gap-1.5" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)', color: 'hsl(24 95% 53%)' }}>
              <HiOutlinePlusSm className="w-4 h-4" /> Add
            </button>
          </div>
          {competitorUrls.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {competitorUrls.map((url, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)', color: 'hsl(20 40% 10%)' }}>
                  <HiOutlineExternalLink className="w-3 h-3" />
                  {url.length > 30 ? url.slice(0, 30) + '...' : url}
                  <button onClick={() => setCompetitorUrls(prev => prev.filter((_, idx) => idx !== i))} className="hover:opacity-70">
                    <HiOutlineX className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button onClick={handleAnalyze} disabled={loading || !contentInput.trim()} className="py-3 px-6 rounded-xl text-sm font-semibold text-white transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg flex items-center gap-2" style={{ background: loading ? 'hsl(20 25% 45%)' : 'hsl(12 80% 50%)' }}>
            {loading ? (
              <>
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" /><path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
                Analyzing...
              </>
            ) : (
              <>
                <HiOutlineSearch className="w-4 h-4" />
                Analyze SEO
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm text-red-700">{error}</p>
            <button onClick={handleAnalyze} className="mt-2 text-xs font-medium text-red-600 flex items-center gap-1 hover:underline">
              <HiOutlineRefresh className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        )}
      </div>

      {/* Agent Activity */}
      <AgentActivityPanel
        isConnected={agentEvents.isConnected}
        events={agentEvents.events}
        thinkingEvents={agentEvents.thinkingEvents}
        lastThinkingMessage={agentEvents.lastThinkingMessage}
        activeAgentId={agentEvents.activeAgentId}
        activeAgentName={agentEvents.activeAgentName}
        isProcessing={agentEvents.isProcessing}
        className="rounded-2xl"
      />

      {/* Loading */}
      {loading && !seoData && (
        <div className="rounded-2xl border p-8 space-y-4" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
          <div className="animate-pulse space-y-4">
            <div className="flex justify-center"><div className="w-36 h-36 rounded-full" style={{ background: 'hsl(30 30% 90%)' }} /></div>
            <div className="h-4 rounded-lg w-1/2 mx-auto" style={{ background: 'hsl(30 30% 90%)' }} />
            <div className="grid grid-cols-2 gap-4">
              <div className="h-24 rounded-lg" style={{ background: 'hsl(30 30% 90%)' }} />
              <div className="h-24 rounded-lg" style={{ background: 'hsl(30 30% 90%)' }} />
            </div>
          </div>
          <p className="text-sm text-center pt-2" style={{ color: 'hsl(20 25% 45%)' }}>Analyzing content for SEO insights...</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && !seoData && (
        <div className="rounded-2xl border p-12 flex flex-col items-center justify-center text-center" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)', minHeight: '300px' }}>
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'hsl(30 35% 92%)' }}>
            <HiOutlineChartBar className="w-8 h-8" style={{ color: 'hsl(20 25% 45%)' }} />
          </div>
          <h3 className="text-base font-semibold mb-2" style={{ color: 'hsl(20 40% 10%)' }}>Paste your content or URL to get SEO insights</h3>
          <p className="text-sm max-w-sm" style={{ color: 'hsl(20 25% 45%)' }}>Get a comprehensive SEO analysis including keyword density, readability, meta suggestions, and competitor comparison.</p>
        </div>
      )}

      {/* Results */}
      {seoData && (
        <div className="space-y-6">
          {/* Score + Readability Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl border p-6 text-center" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
              <h4 className="text-sm font-semibold mb-4" style={{ color: 'hsl(20 40% 10%)' }}>Overall SEO Score</h4>
              <ScoreCircle score={seoData?.overall_score ?? 0} />
            </div>
            <div className="rounded-2xl border p-6" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
              <h4 className="text-sm font-semibold mb-4" style={{ color: 'hsl(20 40% 10%)' }}>Readability</h4>
              <div className="flex items-center gap-3 mb-4">
                <span className="text-3xl font-bold" style={{ color: 'hsl(24 95% 53%)' }}>{seoData?.readability?.score ?? 'N/A'}</span>
                <span className="text-xs px-3 py-1 rounded-full font-medium" style={{ background: 'hsl(24 95% 93%)', color: 'hsl(24 95% 40%)' }}>
                  {seoData?.readability?.level ?? 'Unknown'}
                </span>
              </div>
              {readabilitySuggestions.length > 0 && (
                <ul className="space-y-2">
                  {readabilitySuggestions.map((s, i) => (
                    <li key={i} className="text-xs flex items-start gap-2" style={{ color: 'hsl(20 25% 45%)' }}>
                      <span className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ background: 'hsl(24 95% 53%)' }} />
                      {s}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Keyword Analysis */}
          <div className="rounded-2xl border p-6" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
            <h4 className="text-sm font-semibold mb-4" style={{ color: 'hsl(20 40% 10%)' }}>Keyword Analysis</h4>
            {primaryKeywords.length > 0 && (
              <div className="overflow-x-auto mb-4">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b" style={{ borderColor: 'hsl(30 35% 88%)' }}>
                      <th className="text-left py-2 pr-4 text-xs font-medium" style={{ color: 'hsl(20 25% 45%)' }}>Keyword</th>
                      <th className="text-left py-2 pr-4 text-xs font-medium" style={{ color: 'hsl(20 25% 45%)' }}>Density</th>
                      <th className="text-left py-2 text-xs font-medium" style={{ color: 'hsl(20 25% 45%)' }}>Recommendation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {primaryKeywords.map((kw, i) => (
                      <tr key={i} className="border-b last:border-b-0" style={{ borderColor: 'hsl(30 35% 88%)' }}>
                        <td className="py-3 pr-4 font-medium" style={{ color: 'hsl(20 40% 10%)' }}>{kw?.keyword ?? ''}</td>
                        <td className="py-3 pr-4" style={{ color: 'hsl(24 95% 53%)' }}>{kw?.density ?? ''}</td>
                        <td className="py-3 text-xs" style={{ color: 'hsl(20 25% 45%)' }}>{kw?.recommendation ?? ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {missingKeywords.length > 0 && (
              <div>
                <p className="text-xs font-medium mb-2" style={{ color: 'hsl(20 25% 45%)' }}>Missing Keywords</p>
                <div className="flex flex-wrap gap-2">
                  {missingKeywords.map((kw, i) => (
                    <span key={i} className="text-xs px-3 py-1 rounded-full border" style={{ background: 'hsl(0 80% 95%)', borderColor: 'hsl(0 80% 85%)', color: 'hsl(0 80% 40%)' }}>
                      + {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Meta Suggestions */}
          {seoData?.meta_suggestions && (
            <div className="rounded-2xl border p-6 space-y-4" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
              <h4 className="text-sm font-semibold" style={{ color: 'hsl(20 40% 10%)' }}>Meta Suggestions</h4>
              {seoData.meta_suggestions.title_tag && (
                <CopyableBox label="Title Tag" text={seoData.meta_suggestions.title_tag} />
              )}
              {seoData.meta_suggestions.meta_description && (
                <CopyableBox label="Meta Description" text={seoData.meta_suggestions.meta_description} />
              )}
              {seoData.meta_suggestions.h1_suggestion && (
                <CopyableBox label="H1 Suggestion" text={seoData.meta_suggestions.h1_suggestion} />
              )}
            </div>
          )}

          {/* Competitor Comparison */}
          {competitors.length > 0 && (
            <div className="rounded-2xl border p-6" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
              <h4 className="text-sm font-semibold mb-4" style={{ color: 'hsl(20 40% 10%)' }}>Competitor Comparison</h4>
              <div className="space-y-4">
                {competitors.map((comp, i) => (
                  <div key={i} className="rounded-xl border p-5 space-y-3" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)' }}>
                    <p className="text-sm font-medium flex items-center gap-2" style={{ color: 'hsl(20 40% 10%)' }}>
                      <HiOutlineExternalLink className="w-4 h-4 flex-shrink-0" style={{ color: 'hsl(24 95% 53%)' }} />
                      {comp?.competitor_url ?? 'Unknown'}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="rounded-lg p-3 border" style={{ background: 'hsl(120 40% 97%)', borderColor: 'hsl(120 30% 88%)' }}>
                        <p className="text-xs font-medium mb-1 text-green-700">Strengths</p>
                        <p className="text-xs text-green-800">{comp?.strengths ?? ''}</p>
                      </div>
                      <div className="rounded-lg p-3 border" style={{ background: 'hsl(0 40% 97%)', borderColor: 'hsl(0 30% 88%)' }}>
                        <p className="text-xs font-medium mb-1 text-red-700">Weaknesses</p>
                        <p className="text-xs text-red-800">{comp?.weaknesses ?? ''}</p>
                      </div>
                      <div className="rounded-lg p-3 border" style={{ background: 'hsl(210 40% 97%)', borderColor: 'hsl(210 30% 88%)' }}>
                        <p className="text-xs font-medium mb-1 text-blue-700">Opportunities</p>
                        <p className="text-xs text-blue-800">{comp?.opportunities ?? ''}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommendations */}
          {recommendations.length > 0 && (
            <div className="rounded-2xl border p-6" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
              <h4 className="text-sm font-semibold mb-4" style={{ color: 'hsl(20 40% 10%)' }}>Recommendations</h4>
              <div className="space-y-3">
                {recommendations.map((rec, i) => (
                  <div key={i} className="flex items-start gap-3 rounded-xl border p-4" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)' }}>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium border flex-shrink-0 mt-0.5 ${getPriorityColor(rec?.priority ?? '')}`}>
                      {rec?.priority ?? 'N/A'}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium mb-0.5" style={{ color: 'hsl(20 25% 45%)' }}>{rec?.category ?? ''}</p>
                      <p className="text-sm" style={{ color: 'hsl(20 40% 10%)' }}>{rec?.action ?? ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ---- GRAPHICS STUDIO SCREEN ----
function GraphicsScreen({ onActivity, sampleMode }: { onActivity: (a: ActivityItem) => void; sampleMode: boolean }) {
  const [description, setDescription] = useState('')
  const [format, setFormat] = useState('Blog Hero')
  const [styleNotes, setStyleNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [graphicData, setGraphicData] = useState<GraphicResponse | null>(null)
  const [imageFiles, setImageFiles] = useState<ArtifactFile[]>([])
  const [sessionId, setSessionId] = useState<string | null>(null)
  const agentEvents = useLyzrAgentEvents(sessionId)

  useEffect(() => {
    if (sampleMode) {
      setGraphicData({ description: 'A futuristic marketing dashboard with AI-powered analytics visualizations', style_notes: 'Vibrant gradients, clean UI elements, tech-forward aesthetic', format: 'Blog Hero' })
      setDescription('AI-powered marketing dashboard')
      setFormat('Blog Hero')
      setImageFiles([{ file_url: 'https://placehold.co/1200x630/F97316/FFFFFF?text=AI+Marketing+Hero', name: 'sample-hero.png', format_type: 'png' }])
    }
  }, [sampleMode])

  const handleGenerate = async () => {
    if (!description.trim()) return
    setLoading(true)
    setError('')
    setGraphicData(null)
    setImageFiles([])
    agentEvents.setProcessing(true)

    const message = `Create a ${format} graphic: ${description}${styleNotes ? `. Style: ${styleNotes}` : ''}`

    try {
      const result = await callAIAgent(message, GRAPHIC_DESIGNER_ID)
      if (result?.session_id) setSessionId(result.session_id)
      agentEvents.setProcessing(false)

      if (result?.success) {
        const data = result?.response?.result as GraphicResponse
        setGraphicData(data ?? null)

        const artifacts = Array.isArray(result?.module_outputs?.artifact_files) ? result.module_outputs.artifact_files : []
        setImageFiles(artifacts as ArtifactFile[])

        onActivity({ type: 'graphic', title: `Created ${format}: "${description.slice(0, 40)}${description.length > 40 ? '...' : ''}"`, timestamp: formatTimestamp() })
      } else {
        setError(result?.error ?? result?.response?.message ?? 'Failed to generate graphic. Please try again.')
      }
    } catch (err) {
      agentEvents.setProcessing(false)
      setError('Network error. Please check your connection and try again.')
    }
    setLoading(false)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight" style={{ color: 'hsl(20 40% 10%)', letterSpacing: '-0.01em' }}>Graphics Studio</h2>
        <p className="text-sm mt-1" style={{ color: 'hsl(20 25% 45%)' }}>Create stunning marketing visuals with AI-powered image generation.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Input Panel */}
        <div className="lg:col-span-2 space-y-5">
          <div className="rounded-2xl border p-6 space-y-5" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'hsl(20 40% 10%)' }}>Description</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the visual you need... e.g., A minimalist hero image for a blog about AI trends" rows={4} className="w-full px-4 py-3 rounded-xl text-sm border outline-none focus:ring-2 resize-none transition-all" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)', color: 'hsl(20 40% 10%)' }} />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'hsl(20 40% 10%)' }}>Format</label>
              <div className="relative">
                <select value={format} onChange={(e) => setFormat(e.target.value)} className="w-full px-4 py-2.5 rounded-xl text-sm border outline-none focus:ring-2 appearance-none transition-all" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)', color: 'hsl(20 40% 10%)' }}>
                  <option value="Blog Hero">Blog Hero</option>
                  <option value="Social Post">Social Post</option>
                  <option value="Banner">Banner</option>
                  <option value="Custom">Custom</option>
                </select>
                <HiOutlineChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: 'hsl(20 25% 45%)' }} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'hsl(20 40% 10%)' }}>Style Notes (Optional)</label>
              <input type="text" value={styleNotes} onChange={(e) => setStyleNotes(e.target.value)} placeholder="e.g., Vibrant colors, minimalist, corporate" className="w-full px-4 py-2.5 rounded-xl text-sm border outline-none focus:ring-2 transition-all" style={{ background: 'white', borderColor: 'hsl(30 35% 88%)', color: 'hsl(20 40% 10%)' }} />
            </div>

            <button onClick={handleGenerate} disabled={loading || !description.trim()} className="w-full py-3 rounded-xl text-sm font-semibold text-white transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg flex items-center justify-center gap-2" style={{ background: loading ? 'hsl(20 25% 45%)' : '#8b5cf6' }}>
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" /><path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
                  Generating...
                </>
              ) : (
                <>
                  <HiOutlinePhotograph className="w-4 h-4" />
                  Generate Graphic
                </>
              )}
            </button>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="text-sm text-red-700">{error}</p>
                <button onClick={handleGenerate} className="mt-2 text-xs font-medium text-red-600 flex items-center gap-1 hover:underline">
                  <HiOutlineRefresh className="w-3.5 h-3.5" /> Retry
                </button>
              </div>
            )}
          </div>

          {/* Agent Activity */}
          <AgentActivityPanel
            isConnected={agentEvents.isConnected}
            events={agentEvents.events}
            thinkingEvents={agentEvents.thinkingEvents}
            lastThinkingMessage={agentEvents.lastThinkingMessage}
            activeAgentId={agentEvents.activeAgentId}
            activeAgentName={agentEvents.activeAgentName}
            isProcessing={agentEvents.isProcessing}
            className="rounded-2xl"
          />
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-3">
          {loading && imageFiles.length === 0 && (
            <div className="rounded-2xl border p-8" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
              <div className="animate-pulse space-y-4">
                <div className="w-full aspect-video rounded-xl" style={{ background: 'hsl(30 30% 90%)' }} />
                <div className="h-4 rounded-lg w-3/4" style={{ background: 'hsl(30 30% 90%)' }} />
                <div className="h-4 rounded-lg w-1/2" style={{ background: 'hsl(30 30% 90%)' }} />
              </div>
              <p className="text-sm text-center pt-4" style={{ color: 'hsl(20 25% 45%)' }}>Generating your graphic...</p>
            </div>
          )}

          {!loading && imageFiles.length === 0 && !graphicData && (
            <div className="rounded-2xl border p-12 flex flex-col items-center justify-center text-center" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)', minHeight: '400px' }}>
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'hsl(30 35% 92%)' }}>
                <HiOutlinePhotograph className="w-8 h-8" style={{ color: 'hsl(20 25% 45%)' }} />
              </div>
              <h3 className="text-base font-semibold mb-2" style={{ color: 'hsl(20 40% 10%)' }}>Describe the visual you need and select a format</h3>
              <p className="text-sm max-w-sm" style={{ color: 'hsl(20 25% 45%)' }}>Our AI will generate professional marketing graphics including blog heroes, social media posts, and banners.</p>
            </div>
          )}

          {(imageFiles.length > 0 || graphicData) && (
            <div className="space-y-5">
              {imageFiles.map((file, i) => (
                <div key={i} className="rounded-2xl border overflow-hidden" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
                  <div className="relative">
                    <img src={file?.file_url ?? ''} alt={file?.name ?? 'Generated graphic'} className="w-full object-cover" style={{ maxHeight: '500px' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                  </div>
                  <div className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium" style={{ color: 'hsl(20 40% 10%)' }}>{file?.name ?? 'Generated Image'}</p>
                      <p className="text-xs" style={{ color: 'hsl(20 25% 45%)' }}>{file?.format_type ?? graphicData?.format ?? format}</p>
                    </div>
                    <a href={file?.file_url ?? '#'} download={file?.name ?? 'image'} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-white transition-all hover:shadow-md" style={{ background: '#8b5cf6' }}>
                      <HiOutlineDownload className="w-4 h-4" /> Download
                    </a>
                  </div>
                </div>
              ))}

              {graphicData && (
                <div className="rounded-2xl border p-6 space-y-4" style={{ background: 'hsl(30 40% 96%)', borderColor: 'hsl(30 35% 88%)' }}>
                  {graphicData?.description && (
                    <div>
                      <p className="text-xs font-medium mb-1" style={{ color: 'hsl(20 25% 45%)' }}>Description</p>
                      <p className="text-sm" style={{ color: 'hsl(20 40% 10%)' }}>{graphicData.description}</p>
                    </div>
                  )}
                  {graphicData?.style_notes && (
                    <div>
                      <p className="text-xs font-medium mb-1" style={{ color: 'hsl(20 25% 45%)' }}>Style Notes</p>
                      <p className="text-sm" style={{ color: 'hsl(20 40% 10%)' }}>{graphicData.style_notes}</p>
                    </div>
                  )}
                  {graphicData?.format && (
                    <div>
                      <p className="text-xs font-medium mb-1" style={{ color: 'hsl(20 25% 45%)' }}>Format</p>
                      <span className="text-xs px-3 py-1 rounded-full font-medium" style={{ background: '#f3e8ff', color: '#7c3aed' }}>{graphicData.format}</span>
                    </div>
                  )}
                  <button onClick={handleGenerate} disabled={loading || !description.trim()} className="flex items-center gap-1.5 text-sm font-medium transition-all hover:opacity-80" style={{ color: '#8b5cf6' }}>
                    <HiOutlineRefresh className="w-4 h-4" /> Regenerate
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ---- MAIN PAGE ----
export default function Page() {
  const [activeScreen, setActiveScreen] = useState<Screen>('dashboard')
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [sampleMode, setSampleMode] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const addActivity = useCallback((activity: ActivityItem) => {
    setActivities(prev => [activity, ...prev].slice(0, 20))
  }, [])

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen font-sans" >
        <div className="flex min-h-screen" style={{ background: 'hsl(30 40% 98%)', color: 'hsl(20 40% 10%)' }}>
          <Sidebar activeScreen={activeScreen} onNavigate={setActiveScreen} mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

          <main className="flex-1 min-w-0 overflow-y-auto">
            {/* Top Bar */}
            <div className="sticky top-0 z-30 border-b px-4 md:px-8 py-3 flex items-center justify-between backdrop-blur-[16px]" style={{ background: 'hsla(30, 40%, 98%, 0.85)', borderColor: 'hsl(30 35% 88%)' }}>
              <button onClick={() => setMobileMenuOpen(true)} className="md:hidden p-2 rounded-lg transition-all" style={{ color: 'hsl(20 25% 45%)' }}>
                <HiOutlineMenu className="w-5 h-5" />
              </button>
              <div className="flex-1" />
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium" style={{ color: 'hsl(20 25% 45%)' }}>Sample Data</span>
                <button onClick={() => setSampleMode(!sampleMode)} className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-300" style={{ background: sampleMode ? 'hsl(24 95% 53%)' : 'hsl(30 30% 85%)' }}>
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-300 ${sampleMode ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-4 md:p-8 max-w-6xl mx-auto" style={{ letterSpacing: '-0.01em', lineHeight: '1.55' }}>
              {activeScreen === 'dashboard' && (
                <DashboardScreen onNavigate={setActiveScreen} activities={activities} sampleMode={sampleMode} />
              )}
              {activeScreen === 'content' && (
                <ContentStudioScreen onActivity={addActivity} sampleMode={sampleMode} />
              )}
              {activeScreen === 'seo' && (
                <SEOScreen onActivity={addActivity} sampleMode={sampleMode} />
              )}
              {activeScreen === 'graphics' && (
                <GraphicsScreen onActivity={addActivity} sampleMode={sampleMode} />
              )}
            </div>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
