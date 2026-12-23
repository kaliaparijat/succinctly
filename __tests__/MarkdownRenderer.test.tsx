import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import MarkdownRenderer from '@/components/cards/markdown/MarkdownRenderer'

describe('MarkdownRenderer', () => {
  it('renders a paragraph with bold applied', () => {
    const { container } = render(<MarkdownRenderer src="Hello **world**" placeholder="" />)
    expect(container.querySelector('strong')?.textContent).toBe('world')
  })

  it('renders a fenced code block via CodeBlock', () => {
    const { container } = render(<MarkdownRenderer src={'```python\ndef f():\n    pass\n```'} placeholder="" />)
    expect(container.querySelector('.hljs-keyword')).not.toBeNull()
  })

  it('renders a math block via KaTeX', () => {
    const { container } = render(<MarkdownRenderer src="$$x^2$$" placeholder="" />)
    expect(container.querySelector('.katex')).not.toBeNull()
  })

  // #29: guards against putting the 0.8em wrapper size back. It cannot prove the rendered size
  // (jsdom loads no CSS); the final size is verified in a browser (see the spec's Verification Notes).
  it('does not set an inline font size on the display math wrapper (#29)', () => {
    const { container } = render(<MarkdownRenderer src="$$x^2$$" placeholder="" />)
    const wrapper = container.querySelector('.katex-display')!.parentElement as HTMLElement
    expect(wrapper.style.fontSize).toBe('')
  })

  it('lets a long display formula scroll horizontally (#29)', () => {
    const { container } = render(<MarkdownRenderer src="$$x^2$$" placeholder="" />)
    const wrapper = container.querySelector('.katex-display')!.parentElement as HTMLElement
    expect(wrapper).toHaveClass('overflow-x-auto')
  })

  it('renders a list as <ul><li>', () => {
    const { container } = render(<MarkdownRenderer src={'- one\n- two'} placeholder="" />)
    const items = container.querySelectorAll('li')
    expect(items).toHaveLength(2)
    expect(items[0].textContent).toBe('one')
    expect(items[1].textContent).toBe('two')
  })

  it('shows the placeholder for empty source', () => {
    const { getByText } = render(<MarkdownRenderer src="" placeholder="What's the question?" />)
    expect(getByText("What's the question?")).toBeInTheDocument()
  })

  it('shows the placeholder for whitespace-only source', () => {
    const { getByText } = render(<MarkdownRenderer src={'   \n  '} placeholder="Write the answer…" />)
    expect(getByText('Write the answer…')).toBeInTheDocument()
  })

  it('does not center a single paragraph or multi-block content (left-aligned by .card-text)', () => {
    const single = render(<MarkdownRenderer src="Just one paragraph" placeholder="" />)
    expect((single.container.firstElementChild as HTMLElement).style.textAlign).toBe('')
    const multi = render(<MarkdownRenderer src={'Para one\n\n- a\n- b'} placeholder="" />)
    expect((multi.container.firstElementChild as HTMLElement).style.textAlign).toBe('')
  })
})

describe('MarkdownRenderer — card typography', () => {
  it('puts the shared .card-text style on the root', () => {
    const { container } = render(<MarkdownRenderer src="Hello" placeholder="p" />)
    expect(container.firstElementChild).toHaveClass('card-text')
  })

  it('puts .card-text on the placeholder, which is neither serif nor centered', () => {
    const { getByText } = render(<MarkdownRenderer src="" placeholder="What's the question?" />)
    const placeholder = getByText("What's the question?")
    expect(placeholder).toHaveClass('card-text')
    expect(placeholder).not.toHaveClass('font-display')
    expect(placeholder).not.toHaveClass('text-center')
  })

  it('renders text blocks and lists with .rt and the inherited font, so list items match text', () => {
    const { container } = render(
      <MarkdownRenderer src={'Hello **a**\n\n- one **b**'} placeholder="p" />
    )
    const text = container.querySelector('div.rt') as HTMLElement
    const list = container.querySelector('ul') as HTMLElement
    expect(list).toHaveClass('rt')
    for (const el of [text, list]) {
      expect(el).not.toHaveClass('font-display')
      expect(el.style.fontSize).toBe('')
      expect(el.style.lineHeight).toBe('')
      expect(el.style.letterSpacing).toBe('')
    }
    expect(list.querySelector('strong')?.textContent).toBe('b')
  })

  it('sets no inline font size unless a size is passed', () => {
    const { container } = render(<MarkdownRenderer src="Hello" placeholder="p" />)
    expect((container.firstElementChild as HTMLElement).style.fontSize).toBe('')
  })
})

describe('MarkdownRenderer — size', () => {
  it('sets no inline font size: the shared card-text style owns it', () => {
    const { container } = render(<MarkdownRenderer src={'Hello\n\n- one'} placeholder="p" />)
    expect((container.firstElementChild as HTMLElement).style.fontSize).toBe('')
  })
})
