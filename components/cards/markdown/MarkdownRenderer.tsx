import katex from 'katex'
import { parseMarkdown, renderInline, type MarkdownBlock } from '@/lib/markdown'
import CodeBlock from '@/components/cards/markdown/CodeBlock'

interface Props {
  src: string
  placeholder: string
  /**
   * Optional override of the base text size (number = pixels; string = any CSS length). Unset, the
   * shared .card-text style owns the size. Retired once callers stop passing it (issue #26).
   */
  size?: number | string
  codeSize?: number
  ink?: string
}

// Text blocks and lists inherit the root's .card-text font; code is sized relative to it (CodeBlock).
function Block({ block, codeSize }: { block: MarkdownBlock; codeSize?: number }) {
  if (block.type === 'text') {
    return <div className="rt" dangerouslySetInnerHTML={{ __html: renderInline(block.text) }} />
  }

  if (block.type === 'math') {
    const html = (() => {
      try {
        return katex.renderToString(block.tex, { throwOnError: false, displayMode: true })
      } catch {
        return block.tex
      }
    })()
    return <div style={{ fontSize: '0.8em' }} className="overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />
  }

  if (block.type === 'code') {
    return <CodeBlock lang={block.lang} body={block.body} size={codeSize} />
  }

  if (block.type === 'list') {
    return (
      <ul className="rt m-0 pl-[1.1em]">
        {block.items.map((item, i) => (
          <li key={i} dangerouslySetInnerHTML={{ __html: renderInline(item) }} />
        ))}
      </ul>
    )
  }

  if (block.type === 'image') {
    return block.src ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={block.src} alt={block.alt} className="block max-w-full rounded-[10px] object-contain" style={{ maxHeight: '9em' }} />
    ) : (
      <div
        className="flex items-center justify-center rounded-[10px] border-[1.5px] border-dashed font-mono text-[10px] uppercase tracking-[0.6px] opacity-70"
        style={{ height: '5em', borderColor: 'currentColor' }}
      >
        Image
      </div>
    )
  }

  return null
}

export default function MarkdownRenderer({ src, placeholder, size, codeSize, ink = 'var(--card-ink)' }: Props) {
  const blocks = parseMarkdown(src)
  const fontSize = typeof size === 'number' ? `${size}px` : size

  if (!blocks.length) {
    return (
      <div className="card-text" style={{ fontSize, color: ink, opacity: 0.3 }}>
        {placeholder}
      </div>
    )
  }

  return (
    <div className="card-text flex flex-col" style={{ fontSize, gap: '0.55em', color: ink }}>
      {blocks.map((block, i) => (
        <Block key={i} block={block} codeSize={codeSize} />
      ))}
    </div>
  )
}
